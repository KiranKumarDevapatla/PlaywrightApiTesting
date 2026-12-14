/**
 * 09 - Authenticated DELETE Request & 404 Verification
 * Chains POST -> POST /auth -> DELETE -> GET (expecting 404 Not Found to prove deletion persisted).
 */
import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";
import { DateTime } from "luxon";


test("Delete Request  using crud operation", async ({ request }) => {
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
  console.log("post");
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
 

  // DELETE (Restful Booker returns 201 Created with text "Created"; standard REST APIs return 200 or 204).

  
    const deleteapi = await request.delete(`/booking/${bookingid}`, {
      headers: { Cookie: `token=${token}`, "Content-Type": "application/json" },
    });

    expect(deleteapi.ok()).toBeTruthy();
    const deletebody=await deleteapi.text();
    console.log("delete")
    console.log(deletebody);


  // Always verify deletion with a follow-up GET expecting 404 Not Found (use .text() because 404 is plain text).
    const getapi = await request.get(`/booking/${bookingid}`);
    expect(getapi.ok()).toBeFalsy();
    expect(getapi.status()).toBe(404)

    const getbody=await getapi.text();
    console.log("after delete");
    console.log(getbody);
 






});
