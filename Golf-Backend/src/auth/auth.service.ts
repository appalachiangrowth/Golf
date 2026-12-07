import { BadRequestException, ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

const BCRYPT_ROUNDS = 12;
/** Used to keep login timing identical whether or not the account exists. */
const DUMMY_HASH = '$2b$12$j92hbe4GVugC/.fkjR2A/uIoQKy/MWbgrrwSsN5.GCoEPllvxrn1q';

export interface JwtPayload {
  sub: string;
  role: Role;
}

export interface CreateAccountInput {
  firstName: string;
  lastName?: string;
  username?: string;
  email?: string;
  phone?: string;
  password: string;
  role?: Role;
}

export type PublicUser = ReturnType<AuthService['toPublic']>;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  toPublic(u: User) {
    return {
      id: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      username: u.username,
      phone: u.phone,
      role: u.role,
    };
  }

  sign(user: User): string {
    const payload: JwtPayload = { sub: user.id, role: user.role };
    return this.jwt.sign(payload);
  }

  session(user: User) {
    return { accessToken: this.sign(user), user: this.toPublic(user) };
  }

  /** Validates a Bearer token and returns the *current* user from the database. */
  async userFromToken(token: string): Promise<User> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Your session has expired. Please sign in again.');
    }
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Account not found. Please sign in again.');
    return user;
  }

  /** POST /auth/login — identifier is an email or a username. */
  async login(identifier: string, password: string) {
    const id = identifier.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({ where: id.includes('@') ? { email: id } : { username: id } });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !user.passwordHash || !ok) throw new UnauthorizedException('Incorrect email/username or password.');
    this.logger.log(`Sign-in: ${user.username ?? user.email} (${user.role})`);
    return this.session(user);
  }

  /**
   * Creates a password account. If a guest record already exists for the
   * same phone/email (from earlier web or WhatsApp bookings) and has no
   * password yet, that record is upgraded so past bookings stay linked.
   */
  async createAccount(input: CreateAccountInput): Promise<User> {
    const username = input.username?.trim().toLowerCase() || undefined;
    const email = input.email?.trim().toLowerCase() || undefined;
    const phone = input.phone || undefined;
    if (!email && !username) throw new BadRequestException('Add an email or a username.');

    if (username) {
      const taken = await this.prisma.user.findUnique({ where: { username } });
      if (taken) throw new ConflictException('That username is already taken.');
    }
    const byEmail = email ? await this.prisma.user.findUnique({ where: { email } }) : null;
    const byPhone = phone ? await this.prisma.user.findUnique({ where: { phone } }) : null;
    if (byEmail?.passwordHash) throw new ConflictException('An account with that email already exists. Please sign in.');
    if (byPhone?.passwordHash) throw new ConflictException('An account with that WhatsApp number already exists. Please sign in.');
    if (byEmail && byPhone && byEmail.id !== byPhone.id) {
      throw new ConflictException('That email and WhatsApp number belong to two different guests. Please contact the front desk.');
    }

    const passwordHash = await this.hashPassword(input.password);
    const data = {
      firstName: input.firstName.trim(),
      lastName: input.lastName?.trim() ?? '',
      username: username ?? null,
      email: email ?? null,
      phone: phone ?? null,
      passwordHash,
      role: input.role ?? Role.USER,
    };
    const guest = byPhone ?? byEmail;
    try {
      return guest
        ? await this.prisma.user.update({ where: { id: guest.id }, data })
        : await this.prisma.user.create({ data });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('That email, username or WhatsApp number is already in use.');
      }
      throw err;
    }
  }
}
