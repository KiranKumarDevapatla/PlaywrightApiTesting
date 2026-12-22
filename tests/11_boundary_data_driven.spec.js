/**
 * 11 - Data-Driven Boundary-Value Testing
 * Uses a factory function + test case overrides in a loop to register isolated boundary tests in Playwright.
 */
import { test, expect } from "@playwright/test";
import { buildBookingPayload } from "../utils/bookingDataFactory.js";
// import { faker } from '@faker-js/faker';
// import { DateTime } from 'luxon';

// Factory function creates a fresh valid payload per test so parallel runs never share mutable objects.
const buildBasePayload = () => ({
  firstname: faker.person.firstName(),
  lastname: faker.person.lastName(),
  totalprice: faker.number.int({ min: 100, max: 1000 }),
  bookingdates: {
    checkin: DateTime.now().toFormat("yyyy-MM-dd"),
    checkout: DateTime.now().plus({ days: 10 }).toFormat("yyyy-MM-dd"),
  },
  depositpaid: true,
  additionalneeds: "super bowls",
});

const testcase = [
  { title: "totalprice is zero", override: { totalprice: 0 } },
  { title: "totalprice is negative", override: { totalprice: -50 } },
  { title: "firstname is empty", override: { firstname: "" } },
  {
    title: "bookingdates !",
    override: { bookingdates: { checkin: "2026-12-20" } },
  },
];

// Loop dynamically registers one independent Playwright test per boundary case.
for (const tc of testcase) {
  test(tc.title, async ({ request }) => {
    // Shallow merge overrides top-level keys; nested overrides (like bookingdates) must supply the full nested object.
    const payload = buildBookingPayload(tc.override);

    const postResponse = await request.post("/booking", { data: payload });
    const status = postResponse.status();
    const body = await postResponse.text();
    console.log(tc.title, "->", status, body);

    expect(status).toBeDefined();
  });
}
