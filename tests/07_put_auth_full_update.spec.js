/**
 * 07 - Authenticated PUT Request (Full Resource Replacement)
 * Chains POST (create) -> POST /auth (token) -> PUT (full update) -> GET (verify persistence).
 * Note: PUT is idempotent and expects the entire resource payload.
 */
import { test, expect } from "@playwright/test";

import { faker } from "@faker-js/faker";
import { DateTime } from "luxon";

test("4 chains with authenticaion put, post, Get", async ({ request }) => {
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

  // POST - Create booking
  const postapiResponse = await request.post("/booking", {
    data: payload,
  });

  expect(postapiResponse.status()).toBe(200);

  const postBody = await postapiResponse.json();
  console.log(postBody);

  expect(postBody.booking).toEqual(payload);
  const bookingId = postBody.bookingid;
  expect(typeof bookingId).toBe("number");

  // generate token

  const tokenapiresponse = await request.post("/auth", {
    data: { username: process.env.API_USERNAME, password: process.env.API_PASSWORD },
  });

  expect(tokenapiresponse.status()).toBe(200);
  const tokenextract = await tokenapiresponse.json();
  const token = tokenextract.token;
  expect(typeof token).toBe("string");

  expect(token.length).toBeGreaterThan(0);

  //put

  // Request payload
  const updatepayload = {
    firstname,
    lastname,
    totalprice,
    depositpaid: true,
    bookingdates: {
      checkin: checkIn,
      checkout: checkout,
    },
    additionalneeds: "super bowls1234",
  };

  // PUT sends the full payload and authenticates using the Cookie token header.
  const putapiresponse = await request.put(`/booking/${bookingId}`, {
    headers: {
      Cookie: `token=${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    data: updatepayload,
  });

  expect(putapiresponse.status()).toBe(200);
  expect(putapiresponse.headers()["content-type"]).toContain(
    "application/json"
  );

  // PUT and GET return the booking object flat at root (not wrapped inside .booking like POST).
  const putbody= await putapiresponse.json();

  expect(putbody).toEqual(updatepayload);
  
  //get

  const getapiresponse= await request.get(`/booking/${bookingId}`)

  expect(getapiresponse.status()).toBe(200);

  const getbody= await getapiresponse.json();

  console.log(getbody);

  expect(getbody).toEqual(updatepayload);
});
