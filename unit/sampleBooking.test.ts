import { describe, it, expect } from 'vitest';
import { sampleBooking, Booking } from '../api/BookingApi';

describe('sampleBooking', () => {
  it('returns the default booking when called with no overrides', () => {
    expect(sampleBooking()).toEqual({
      firstname: 'Jim',
      lastname: 'Brown',
      totalprice: 111,
      depositpaid: true,
      bookingdates: { checkin: '2026-01-01', checkout: '2026-01-05' },
      additionalneeds: 'Breakfast',
    });
  });

  it('replaces only the fields that are overridden', () => {
    const booking = sampleBooking({ totalprice: 5, firstname: 'James' });
    expect(booking.totalprice).toBe(5);
    expect(booking.firstname).toBe('James');
    expect(booking.lastname).toBe('Brown');
  });

  it('returns a new object every call, so tests cannot leak changes into each other', () => {
    const first = sampleBooking();
    first.firstname = 'Changed';
    first.bookingdates.checkin = '1999-01-01';

    const second = sampleBooking();
    expect(second.firstname).toBe('Jim');
    expect(second.bookingdates.checkin).toBe('2026-01-01');
  });

  // Overrides are merged one level deep: a partial bookingdates replaces the whole object.
  // Pass both dates when overriding bookingdates.
  it('replaces bookingdates as a whole rather than merging it', () => {
    const partialDates = { checkin: '2026-02-01' } as Booking['bookingdates'];
    const booking = sampleBooking({ bookingdates: partialDates });
    expect(booking.bookingdates).toEqual({ checkin: '2026-02-01' });
  });
});
