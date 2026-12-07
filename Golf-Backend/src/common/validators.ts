import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';
import { normalizePhone } from './phone.util';

export const PHONE_MESSAGE = 'Please enter a valid WhatsApp number with country code, e.g. +1 555 123 4567';

/** Normalises to E.164 and validates. */
export function IsWhatsappPhone() {
  return applyDecorators(
    Transform(({ value }) => (typeof value === 'string' ? normalizePhone(value) ?? value : value)),
    IsString({ message: PHONE_MESSAGE }),
    Matches(/^\+[1-9]\d{7,14}$/, { message: PHONE_MESSAGE }),
  );
}

/** Trims string input; an empty string becomes undefined (so @IsOptional applies). */
export function Trim() {
  return Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value));
}

export const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
