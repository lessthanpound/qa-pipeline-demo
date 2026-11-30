import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { APIRequestContext } from '@playwright/test';
import { BookingApi, sampleBooking } from '../api/BookingApi';

/**
 * A pretend APIRequestContext: each HTTP method is a mock that records how it was
 * called and returns a fake response, so no real network request is made.
 */
const fakeRequest = (body: unknown = {}) => {
  const response = { json: vi.fn().mockResolvedValue(body) };
  return {
    get: vi.fn().mockResolvedValue(response),
    post: vi.fn().mockResolvedValue(response),
    put: vi.fn().mockResolvedValue(response),
    patch: vi.fn().mockResolvedValue(response),
    delete: vi.fn().mockResolvedValue(response),
  };
};

describe('BookingApi', () => {
  let request: ReturnType<typeof fakeRequest>;
  let api: BookingApi;

  beforeEach(() => {
    request = fakeRequest();
    api = new BookingApi(request as unknown as APIRequestContext);
  });

  describe('auth', () => {
    it('posts the default admin credentials', async () => {
      await api.auth();
      expect(request.post).toHaveBeenCalledWith('/auth', {
        data: { username: 'admin', password: 'password123' },
      });
    });

    it('getToken returns the token from the response body', async () => {
      request = fakeRequest({ token: 'abc123' });
      api = new BookingApi(request as unknown as APIRequestContext);

      expect(await api.getToken()).toBe('abc123');
    });
  });

  describe('reading bookings', () => {
    it('getBooking requests the booking by id', async () => {
      await api.getBooking(42);
      expect(request.get).toHaveBeenCalledWith('/booking/42');
    });

    it('getBookingIds passes name filters as query params', async () => {
      await api.getBookingIds({ firstname: 'Jim', lastname: 'Brown' });
      expect(request.get).toHaveBeenCalledWith('/booking', {
        params: { firstname: 'Jim', lastname: 'Brown' },
      });
    });
  });

  describe('createBooking', () => {
    it('posts the booking as the request body', async () => {
      const booking = sampleBooking();
      await api.createBooking(booking);
      expect(request.post).toHaveBeenCalledWith('/booking', { data: booking });
    });
  });

  // The API specs' "forbidden" tests rely on the Cookie header being left off when no token is given.
  describe('auth header', () => {
    it('updateBooking sends the token as a cookie', async () => {
      const booking = sampleBooking();
      await api.updateBooking(5, booking, 'abc');
      expect(request.put).toHaveBeenCalledWith('/booking/5', {
        data: booking,
        headers: { Cookie: 'token=abc' },
      });
    });

    it('partialUpdateBooking sends the token as a cookie', async () => {
      await api.partialUpdateBooking(5, { totalprice: 1 }, 'abc');
      expect(request.patch).toHaveBeenCalledWith('/booking/5', {
        data: { totalprice: 1 },
        headers: { Cookie: 'token=abc' },
      });
    });

    it('deleteBooking sends the token as a cookie', async () => {
      await api.deleteBooking(5, 'abc');
      expect(request.delete).toHaveBeenCalledWith('/booking/5', {
        headers: { Cookie: 'token=abc' },
      });
    });

    it('sends no cookie when there is no token', async () => {
      await api.updateBooking(5, sampleBooking());
      await api.deleteBooking(5);

      expect(request.put.mock.calls[0][1].headers).toEqual({});
      expect(request.delete.mock.calls[0][1].headers).toEqual({});
    });
  });
});
