import { Prisma } from '@prisma/client';

export type BookingWithRelations = Prisma.BookingGetPayload<{ include: { room: true; user: true } }>;
export type MembershipWithUser = Prisma.MembershipGetPayload<{ include: { user: true } }>;
