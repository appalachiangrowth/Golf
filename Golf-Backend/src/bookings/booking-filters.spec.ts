import { bookingWhere, searchWhere } from './booking-filters';

describe('booking filters', () => {
  it('returns everything when nothing is set', () => {
    expect(bookingWhere({})).toEqual({ AND: [] });
    expect(bookingWhere({ search: '   ' })).toEqual({ AND: [] });
  });

  it('lets a single date win over a range', () => {
    expect(bookingWhere({ date: '2026-12-17', dateFrom: '2026-01-01', dateTo: '2026-01-31' })).toEqual({ AND: [{ bookingDate: '2026-12-17' }] });
  });

  it('rejects impossible dates and reversed ranges', () => {
    expect(() => bookingWhere({ dateFrom: '2026-02-30' })).toThrow('dateFrom');
    expect(() => bookingWhere({ dateFrom: '2026-12-18', dateTo: '2026-12-17' })).toThrow('after');
  });

  it('searches phones by digits only, however they are typed', () => {
    for (const typed of ['+1 (555) 123-4567', '0015551234567', '1 555.123.4567']) {
      expect(searchWhere(typed)?.OR).toContainEqual({ user: { phone: { contains: '15551234567' } } });
    }
    expect(searchWhere('SGZ-1002')?.OR).toHaveLength(2);
  });

  it('treats % and _ as plain text', () => {
    expect(JSON.stringify(searchWhere('%_'))).toContain(JSON.stringify('\\%\\_'));
  });
});
