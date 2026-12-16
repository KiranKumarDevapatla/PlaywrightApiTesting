/**
 * 12 - Response Time (SLA) & HTTP Header Validation
 * Measures GET latency using performance.now() (monotonic timer) and validates HTTP response headers.
 */
import { test, expect } from "@playwright/test";

import { faker } from "@faker-js/faker";

import { DateTime } from "luxon";

test("sla and http", async ({ request }) => {
  const firstname = faker.person.firstName();
  const lastname = faker.person.lastName();
  const totalprice = faker.number.int({ min: 100, max: 1000 });

  const checkIn = DateTime.now().toFormat("yyyy-MM-dd");
  const checkout = DateTime.now().plus({ days: 10 }).toFormat("yyyy-MM-dd");

  // Request payload
  const payload = {
    firstname,
    lastname,
    totalprice,
    depositpaid: true,
    bookingdates: {
      checkin: checkIn,
      checkout: checkout,
    },
    additionalneeds: "super bowls",
  };

  const postResponse = await request.post("/booking", { data: payload });

  expect(postResponse.status()).toBe(200);
  const postBody = await postResponse.json();
  const { bookingid } = postBody;
  console.log(postBody);

  expect(typeof bookingid).toBe("number");

  //get
  const start = performance.now();

  const getResponse = await request.get(`/booking/${bookingid}`);

  const durantionMs = performance.now() - start;

  console.log("Response time(ms ):", Math.round(durantionMs));
  console.log("Headers:", getResponse.headers());

  expect(getResponse.status()).toBe(200);

  expect(durantionMs).toBeLessThan(3000);

  expect(getResponse.headers()["content-type"]).toContain("application/json");

  expect(getResponse.headers()["date"]).toBeDefined();
});
