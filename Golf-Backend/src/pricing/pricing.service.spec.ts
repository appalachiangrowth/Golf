import { PricingService } from './pricing.service';
import { AppConfigService } from '../config/app-config.service';
import { SettingsService } from '../content/settings.service';
import { DEFAULT_CONTENT } from '../content/content.defaults';

describe('PricingService', () => {
  const settings = {
    get: (k: keyof typeof DEFAULT_CONTENT) => DEFAULT_CONTENT[k],
    get clubRentalFee() {
      return DEFAULT_CONTENT.pricing.clubRentalFee;
    },
  } as unknown as SettingsService;
  const pricing = new PricingService({ timeZone: 'America/New_York' } as AppConfigService, settings);

  it('bands hours correctly', () => {
    expect(pricing.rateBand(10)).toBe('offPeak');
    expect(pricing.rateBand(11)).toBe('offPeak');
    expect(pricing.rateBand(12)).toBe('standard');
    expect(pricing.rateBand(16)).toBe('standard');
    expect(pricing.rateBand(17)).toBe('peak');
    expect(pricing.rateBand(22)).toBe('peak');
  });

  it('charges non-members the full rate plus club rental', () => {
    const q = pricing.quote({ hourlyRate: 65, startHour: 16, durationHours: 2, clubRental: true, isMember: false });
    expect(q.roomSubtotal).toBe(130);
    expect(q.subtotal).toBe(140);
    expect(q.discountAmount).toBe(0);
    expect(q.totalAmount).toBe(140);
  });

  it('applies member discounts hour by hour across bands (16:00–18:00 = $35)', () => {
    const q = pricing.quote({ hourlyRate: 65, startHour: 16, durationHours: 2, clubRental: false, isMember: true });
    expect(q.discountAmount).toBe(35);
    expect(q.totalAmount).toBe(95);
    expect(q.peakHours).toBe(1);
  });

  it('uses the peak rate from the peak start hour', () => {
    const q = pricing.quote({ hourlyRate: 65, peakRate: 80, startHour: 16, durationHours: 3, clubRental: false, isMember: false });
    expect(q.roomSubtotal).toBe(65 + 80 + 80);
    expect(q.lines.map((l) => l.rate)).toEqual([65, 80, 80]);
  });

  it('gives $20/hr off-peak and standard, $15/hr peak', () => {
    expect(pricing.quote({ hourlyRate: 45, startHour: 10, durationHours: 3, clubRental: false, isMember: true }).discountAmount).toBe(60);
    expect(pricing.quote({ hourlyRate: 85, startHour: 18, durationHours: 3, clubRental: true, isMember: true }).totalAmount).toBe(255 + 10 - 45);
  });
});
