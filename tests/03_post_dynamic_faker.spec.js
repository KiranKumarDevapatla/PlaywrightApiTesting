/**
 * 03 - POST Request with Dynamic Data (Faker + Luxon)
 * Generates unique values on every run to prevent data collisions and hardcoded dependencies.
 */
const {test,expect}=require('@playwright/test')
import { faker } from '@faker-js/faker'
const {DateTime} =require('luxon');


test('create a post api using dunamic api response', async({request})=>{

  const firstname= faker.person.firstName();
  const lastname= faker.person.lastName();

  const totalprice=faker.number.int(1000);

  // Luxon format note: 'MM' is months (01-12); lowercase 'mm' is minutes (00-59).
  const checkIn = DateTime.now().toFormat('yyyy-MM-dd');

  const checkout= DateTime.now().plus({day:10}).toFormat('yyyy-MM-dd');

  const apiResponse=await request.post(`/booking`,{
    data: {
      firstname: firstname,
      lastname: lastname,
      totalprice: totalprice,
      depositpaid: true,
      bookingdates: {
        checkin:checkIn,
        checkout: checkout,
      },
      additionalneeds: "super bowls",
    },

  })

  expect(apiResponse.ok()).toBeTruthy();
  expect(apiResponse.status()).toBe(200);

  const apiResponseBody= await apiResponse.json();

  console.log(apiResponseBody);


  expect(apiResponseBody.booking).toHaveProperty("firstname",firstname)
  expect(apiResponseBody.booking).toHaveProperty("lastname",lastname)

  expect(apiResponseBody.booking.bookingdates).toHaveProperty("checkin",checkIn);
  expect(apiResponseBody.booking.bookingdates).toHaveProperty("checkout",checkout);


})