/**
 * 10 - JSON Schema Validation with Ajv
 * Enforces API response contract (required keys, exact data types, and no extra fields) independent of values.
 */
import { test, expect } from "@playwright/test";
import Ajv from "ajv";

import { DateTime } from "luxon";
import { faker } from "@faker-js/faker";

const payloadschema = {
  type: "object",
  // Reject any unexpected keys not explicitly listed in properties.
  additionalProperties: false,
  properties: {
    firstname: {
      type: "string",
    },
    lastname: {
      type: "string",
    },
    totalprice: {
      type: "integer",
    },
    depositpaid: {
      type: "boolean",
    },
    bookingdates: {
      type: "object",
      // Reject any unexpected keys not explicitly listed in properties.
  additionalProperties: false,
      properties: {
        checkin: {
          type: "string",
        },
        checkout: {
          type: "string",
        },
      },
      required: ["checkin", "checkout"],
    },
    additionalneeds: {
      type: "string",
    },
  },
  required: [
    "firstname",
    "lastname",
    "totalprice",
    "depositpaid",
    "bookingdates",
    "additionalneeds",
  ],
};

test("schema validation", async ({ request }) => {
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
  const getapi = await request.get(`/booking/${bookingid}`);
  expect(getapi.status()).toBe(200);
  const getBody = await getapi.json();

  console.log(getBody);

  // allErrors: true collects every schema violation instead of stopping at the first error.
  const ajv = new Ajv({ allErrors: true });
  const validate = ajv.compile(payloadschema);

  const isvalid = validate(getBody);

  // Pass validate.errors as the custom failure message for clear debugging output.
  expect(isvalid, JSON.stringify(validate.errors, null, 2)).toBe(true);
});
