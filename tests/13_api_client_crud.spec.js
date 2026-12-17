
import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";
import { DateTime } from "luxon";

import { BookingClient } from "../api/BookingClient";

test("Booking API - Complete CRUD workflow", async ({ request }) => {
  const booking = new BookingClient(request);

  let bookingId;
  let token;

  try {
    // CREATE TEST DATA
    const firstname = faker.person.firstName();
    const lastname = faker.person.lastName();
    const totalprice = faker.number.int({ min: 100, max: 1000 });

    const checkIn = DateTime.now().toFormat("yyyy-MM-dd");
    const checkout = DateTime.now()
      .plus({ days: 10 })
      .toFormat("yyyy-MM-dd");

    const payload = {
      firstname,
      lastname,
      totalprice,
      depositpaid: true,
      bookingdates: {
        checkin: checkIn,
        checkout,
      },
      additionalneeds: "Extra pillows",
    };

    // CREATE
    const createRes = await booking.createBooking(payload);

    expect(createRes.status()).toBe(200);

    const createData = await createRes.json();
    bookingId = createData.bookingid;

    expect(bookingId).toBeTruthy();

    // AUTHENTICATION
    const authRes = await booking.createToken();

    expect(authRes.status()).toBe(200);

    const authData = await authRes.json();
    token = authData.token;

    expect(token).toBeTruthy();

    // READ
    const getRes = await booking.getBooking(bookingId);

    expect(getRes.status()).toBe(200);

    const getData = await getRes.json();

    expect(getData).toMatchObject(payload);

    // PARTIAL UPDATE
    const partialPayload = {
      firstname: "UpdatedFirstName",
    };

    const partialRes = await booking.partialUpdateBooking(
      bookingId,
      partialPayload,
      token
    );

    expect(partialRes.status()).toBe(200);

    const partialData = await partialRes.json();

    expect(partialData.firstname).toBe("UpdatedFirstName");
    expect(partialData.lastname).toBe(lastname);

    // FULL UPDATE
    const updatePayload = {
      firstname: "Kiran",
      lastname: "Devapatla",
      totalprice: 1500,
      depositpaid: false,
      bookingdates: {
        checkin: checkIn,
        checkout,
      },
      additionalneeds: "Breakfast",
    };

    const updateRes = await booking.updateBooking(
      bookingId,
      updatePayload,
      token
    );

    expect(updateRes.status()).toBe(200);

    const updateData = await updateRes.json();

    expect(updateData).toMatchObject(updatePayload);

    // VERIFY UPDATE
    const verifyRes = await booking.getBooking(bookingId);

    expect(verifyRes.status()).toBe(200);

    const verifyData = await verifyRes.json();

    expect(verifyData.firstname).toBe("Kiran");
    expect(verifyData.totalprice).toBe(1500);

    // DELETE
    const deleteRes = await booking.deleteBooking(bookingId, token);

    expect(deleteRes.status()).toBe(201);

    bookingId = null;

    // VERIFY DELETION
    const deletedRes = await booking.getBooking(createData.bookingid);

    expect(deletedRes.status()).toBe(404);

  } finally {
    // CLEANUP
    if (bookingId && token) {
      await booking.deleteBooking(bookingId, token);
    }
  }
});
