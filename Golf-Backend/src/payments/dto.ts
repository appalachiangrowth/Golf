import { PaymentMode, PaymentProvider } from '@prisma/client';
import { IsBoolean, IsEnum, IsIn, IsOptional, IsString, IsUUID, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Trim } from '../common/validators';

/** Two-decimal currencies only: prices are whole units and are charged as amount × 100. */
export const CURRENCIES = ['usd', 'cad', 'eur', 'gbp', 'aud'] as const;

const MAX_SECRET = 300;
const tooLong = (label: string) => ({ message: `${label} is too long` });

/** Provider-specific fields (stored together as one encrypted JSON document). */
export class ExtraConfigDto {
  /** Square */
  @IsOptional() @Trim() @IsString() @MaxLength(MAX_SECRET, tooLong('Access token'))
  accessToken?: string;

  @IsOptional() @Trim() @IsString() @MaxLength(100, tooLong('Location ID'))
  locationId?: string;

  /** PayPal */
  @IsOptional() @Trim() @IsString() @MaxLength(MAX_SECRET, tooLong('Client secret'))
  clientSecret?: string;

  @IsOptional() @Trim() @IsString() @MaxLength(100, tooLong('Webhook ID'))
  webhookId?: string;

  /** Manual (Zelle / bank transfer) — shown to guests when they book */
  @IsOptional() @Trim() @IsString() @MaxLength(1000, tooLong('Payment instructions'))
  instructions?: string;
}

export class PaymentSettingsDto {
  @IsEnum(PaymentProvider, { message: 'Choose a payment provider' })
  provider: PaymentProvider;

  @IsEnum(PaymentMode, { message: 'Mode must be test or live' })
  mode: PaymentMode;

  @IsOptional()
  @IsIn(CURRENCIES, { message: `Currency must be one of: ${CURRENCIES.join(', ').toUpperCase()}` })
  currency?: string;

  @IsOptional() @Trim() @IsString() @MaxLength(MAX_SECRET, tooLong('Publishable key'))
  publishableKey?: string;

  /** Blank or the masked preview = keep the saved value */
  @IsOptional() @Trim() @IsString() @MaxLength(MAX_SECRET, tooLong('Secret key'))
  secretKey?: string;

  /** Stripe signing secret or Square signature key. Blank or the masked preview = keep the saved value */
  @IsOptional() @Trim() @IsString() @MaxLength(MAX_SECRET, tooLong('Webhook secret'))
  webhookSecret?: string;

  @IsOptional() @ValidateNested() @Type(() => ExtraConfigDto)
  extra?: ExtraConfigDto;
}

export class PaymentEnabledDto {
  @IsEnum(PaymentProvider, { message: 'Choose a payment provider' })
  provider: PaymentProvider;

  @IsBoolean()
  isEnabled: boolean;
}

export class PaymentRefDto {
  @IsUUID('4', { message: 'Unknown payment reference' })
  ref: string;
}
