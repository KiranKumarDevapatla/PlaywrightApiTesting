/**
 * 05 - Negative POST Test (Missing Required Field)
 * Sends a payload omitting 'firstname' and safely inspects non-JSON error text.
 */
const { test, expect } = require("@playwright/test");

test("create post request negative", async ({ request }) => {
    //create post request
 const apiresponse= await request.post(`/booking`, {
    data: {
     
      lastname: "Kiran",
      totalprice: 1000,
      depositpaid: true,
      bookingdates: {
        checkin: "2018-01-01",
        checkout: "2019-01-01",
      },
      additionalneeds: "super bowls",
    },
  });

  console.log(apiresponse.status());
  // Use .text() instead of .json() on error responses because servers often return plain text (e.g. "Internal Server Error").
  const apilogresponse=await apiresponse.text();
  console.log(apilogresponse);

  //validate api code
    expect(apiresponse.ok()).toBeFalsy();

  const status = apiresponse.status();
  // Note: Restful Booker returns 500 here (a backend validation bug); in production APIs assert the exact expected 400 status.
  expect(status).toBeGreaterThanOrEqual(400);
 
 
});
