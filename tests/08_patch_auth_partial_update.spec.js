/**
 * 08 - Authenticated PATCH Request (Partial Resource Update)
 * Sends only the changed fields and verifies both updated fields AND untouched fields remain intact.
 */
import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";
import { DateTime } from "luxon";

test("patch ", async ({ request }) => {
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

  const postApi = await request.post("/booking", { data: payload });

  expect(postApi.status()).toBe(200);

  const postBody = await postApi.json();
  console.log(postBody);

  const { bookingid } = await postApi.json();

  expect(typeof bookingid).toBe("number");

  //auth
  const authApi = await request.post("/auth", {
    data: { username: "admin", password: "password123" },
  });
  expect(authApi.status()).toBe(200);

  const { token } = await authApi.json();
  expect(typeof token).toBe("string");

  expect(token.length).toBeGreaterThan(0);

  // PATCH sends only the fields to modify; omitted fields must remain unchanged on the server.

  const patchpayload = {
    firstname: "kiran raj",
    lastname: "ram charan",
  };

  const PatchApi = await request.patch(`/booking/${bookingid}`, {
    headers: {
      Cookie: `token=${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    data: patchpayload,
  });

  expect(PatchApi.status()).toBe(200);

  expect(PatchApi.headers()["content-type"]).toContain("application/json");

  const Patchbody = await PatchApi.json();
  console.log(Patchbody)

  // Merge original payload with patchpayload to assert updated fields + preserved untouched fields together.
  expect(Patchbody).toEqual({...payload, ...patchpayload});
  expect(Patchbody).toMatchObject({...payload, ...patchpayload});

  //get

  const getapi = await request.get(`/booking/${bookingid}`);
  expect(getapi.status()).toBe(200);

  const getbody = await getapi.json();
  expect(getbody).toEqual({...payload, ...patchpayload});
});
