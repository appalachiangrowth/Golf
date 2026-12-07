import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { IsWhatsappPhone, Trim } from '../common/validators';

export const PASSWORD_RULE = 'Password must be at least 8 characters';
export const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,30}$/;
export const USERNAME_RULE = 'Username must be 3–30 letters, numbers, dots, dashes or underscores';

export class LoginDto {
  /** Email or username */
  @Trim()
  @IsString({ message: 'Enter your email or username' })
  @MinLength(1, { message: 'Enter your email or username' })
  @MaxLength(120)
  identifier: string;

  @IsString()
  @MinLength(1, { message: 'Enter your password' })
  @MaxLength(200)
  password: string;
}

export class RegisterDto {
  @Trim()
  @IsString({ message: 'Please add your first name' })
  @MinLength(1, { message: 'Please add your first name' })
  @MaxLength(60)
  firstName: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  lastName?: string;

  @Trim()
  @IsEmail({}, { message: 'Please enter a valid email' })
  email: string;

  @IsOptional()
  @Trim()
  @Matches(USERNAME_PATTERN, { message: USERNAME_RULE })
  username?: string;

  @IsOptional()
  @IsWhatsappPhone()
  phone?: string;

  @IsString()
  @MinLength(8, { message: PASSWORD_RULE })
  @MaxLength(200)
  password: string;
}

/** Admin-created account (customer or staff admin). */
export class AdminCreateUserDto {
  @Trim()
  @IsString({ message: 'First name is required' })
  @MinLength(1, { message: 'First name is required' })
  @MaxLength(60)
  firstName: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  lastName?: string;

  @IsOptional()
  @Trim()
  @Matches(USERNAME_PATTERN, { message: USERNAME_RULE })
  username?: string;

  @IsOptional()
  @Trim()
  @IsEmail({}, { message: 'Please enter a valid email' })
  email?: string;

  @IsOptional()
  @IsWhatsappPhone()
  phone?: string;

  @IsString()
  @MinLength(8, { message: PASSWORD_RULE })
  @MaxLength(200)
  password: string;

  @IsIn(['USER', 'ADMIN'])
  role: 'USER' | 'ADMIN';
}

export class AdminUpdateUserDto {
  @IsOptional()
  @IsIn(['USER', 'ADMIN'])
  role?: 'USER' | 'ADMIN';

  /** Reset the account's password */
  @IsOptional()
  @IsString()
  @MinLength(8, { message: PASSWORD_RULE })
  @MaxLength(200)
  password?: string;
}
