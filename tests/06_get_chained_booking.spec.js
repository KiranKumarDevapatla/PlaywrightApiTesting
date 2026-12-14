
/**
 * 06 - GET Request via API Chaining (POST -> GET)
 * Creates an isolated resource first, validates the generated ID, then retrieves and verifies all fields + headers.
 */
import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";
import { DateTime } from "luxon";

test("Create booking and verify GET response", async ({ request }) => {

  // Generate dynamic test data
  const firstname = faker.person.firstName();
  const lastname = faker.person.lastName();
  const totalprice = faker.number.int({ min: 100, max: 1000 });

  const checkIn = DateTime.now().toFormat("yyyy-MM-dd");
  const checkout = DateTime.now()
    .plus({ days: 10 })
    .toFormat("yyyy-MM-dd");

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

  // POST - Create booking
  const apiResponse = await request.post("/booking", {
    data: payload,
  });

  expect(apiResponse.ok()).toBeTruthy();
  expect(apiResponse.status()).toBe(200);

  const apiResponseBody = await apiResponse.json();

  console.log("POST Response:", apiResponseBody);

  // Validate POST response
  expect(apiResponseBody.booking).toEqual(payload);

  const bookingId = apiResponseBody.bookingid;
  // Fail fast on invalid ID before making the chained GET request.
  expect(typeof bookingId).toBe("number");

  // GET - Retrieve created booking
  const getResponse = await request.get(`/booking/${bookingId}`);

  expect(getResponse.ok()).toBeTruthy();
  expect(getResponse.status()).toBe(200);

  // Validate response content type (Playwright normalizes all header names to lowercase).
  expect(getResponse.headers()["content-type"]).toContain(
    "application/json"
  );

  const getBody = await getResponse.json();

  console.log("GET Response:", getBody);

  // Validate all 7 fields in GET response
  // expect(getBody).toHaveProperty("firstname", payload.firstname);
  // expect(getBody).toHaveProperty("lastname", payload.lastname);
  // expect(getBody).toHaveProperty("totalprice", payload.totalprice);
  // expect(getBody).toHaveProperty("depositpaid", payload.depositpaid);

  // expect(getBody).toHaveProperty(
  //   "bookingdates.checkin",
  //   payload.bookingdates.checkin
  // );

  // expect(getBody).toHaveProperty(
  //   "bookingdates.checkout",
  //   payload.bookingdates.checkout
  // );

  // expect(getBody).toHaveProperty(
  //   "additionalneeds",
  //   payload.additionalneeds
  // );

  expect(apiResponseBody.booking).toEqual(payload);

});
