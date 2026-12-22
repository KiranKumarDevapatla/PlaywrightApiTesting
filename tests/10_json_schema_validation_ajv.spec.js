/**
 * 10 - JSON Schema Validation with Ajv
 * Enforces API response contract (required keys, exact data types, and no extra fields) independent of values.
 */
import {test,expect} from '../fixtures/apiFixtures.js';
import  bookingSchema  from '../schemas/booking.schema.json';
import { assertValidSchema, assertJsonContentType } from '../utils/apiAssertions.js';

test("schema validation", async ({ bookingApi, testBooking }) => {
  const res = await bookingApi.getBooking(testBooking.bookingid);

  expect(res.status()).toBe(200);
  assertJsonContentType(res);
  assertValidSchema(await res.json(), bookingSchema);
});
