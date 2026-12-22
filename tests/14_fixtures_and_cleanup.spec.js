import { test, expect } from "../fixtures/apiFixtures";

test("fixture and clean up", async ({ bookingApi, testBooking }) => {
  const resApi = await bookingApi.getBooking(testBooking.bookingid);
  expect(resApi.status()).toBe(200);

  expect(await resApi.json()).toMatchObject(testBooking.booking);
});

test("PARTIALUpdate Bookinng", async ({
  bookingApi,
  authToken,
  testBooking,
}) => {
  const updatepayload = await bookingApi.partialUpdateBooking(
    testBooking.bookingid,
    { firstname: "FixtureUpdated" },
    authToken,
  );
  expect(updatepayload.status()).toBe(200);
  expect(await updatepayload.json()).toMatchObject({
    ...testBooking.booking,
    firstname: "FixtureUpdated",
  });
});
