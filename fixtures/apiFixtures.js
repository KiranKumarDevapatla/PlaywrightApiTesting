import { test as base, expect } from '@playwright/test';
import { BookingClient } from '../api/BookingClient';
import { buildBookingPayload } from '../utils/bookingDataFactory.js';


export const test = base.extend({
    bookingApi: async ({ request }, use) => {
        const client = new BookingClient(request);
        await use(client);
    },

    authToken: async ({ bookingApi }, use) => {
        const res = await bookingApi.createToken();
        expect(res.status()).toBe(200);
        const { token } = await res.json();
        expect(typeof token).toBe("string");
expect(token.length).toBeGreaterThan(0);
        await use(token);
    },

    testBooking: async ({ bookingApi, authToken }, use) => {
        const payload = buildBookingPayload();
        const res = await bookingApi.createBooking(payload);
        expect(res.status()).toBe(200);
        const { bookingid, booking } = await res.json();
        expect(typeof bookingid).toBe('number');
        expect(booking).toEqual(payload);

        try {
            await use({ bookingid, booking });
        } finally {
            await bookingApi.deleteBooking(bookingid, authToken);
        }
    }
});

export { expect };


  