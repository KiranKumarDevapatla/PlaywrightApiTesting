import { faker } from "@faker-js/faker";
import { DateTime } from "luxon";

export function buildBookingPayload(override = {}) {
  const payload = {
    firstname: faker.person.firstName(),
    lastname: faker.person.lastName(),
    totalprice: faker.number.int({ min: 100, max: 1000 }),
    depositpaid: true,
    bookingdates: {
      checkin: DateTime.now().toFormat("yyyy-MM-dd"),
      checkout: DateTime.now().plus({ days: 10 }).toFormat("yyyy-MM-dd"),
    },
    additionalneeds: "super bowls",
  };
  return {
    ...payload,
    ...override,
    bookingdates: { ...payload.bookingdates, ...override.bookingdates },
  };
}



export function buildPartialBookingPayload(override = {}) {
  return { firstname: faker.person.firstName(), ...override };
}   