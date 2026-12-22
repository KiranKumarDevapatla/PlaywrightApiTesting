import {test, expect} from "../fixtures/apiFixtures.js"

const bookingHtml = `<!doctype html>
<h1 id="guest-name">Loading...</h1>
<p id="error" hidden></p>
<script>
fetch('http://localhost/api/booking').then(async res => {
  if (res.ok) {
    const data = await res.json();
    document.querySelector('#guest-name').textContent = data.firstname + ' ' + data.lastname;
  } else {
    const error = document.querySelector('#error');
    error.hidden = false;
    error.textContent = 'Failed: ' + res.status;
  }
});
</script>`;

test("API SEED--> UI RENDER --> API CLEANUP", async({page, bookingApi, testBooking})=>{
    const apiResponse= await bookingApi.getBooking(testBooking.bookingid);
    expect(apiResponse.status()).toBe(200);
    const bookingData= await apiResponse.json();

    await page.route("**/api/booking", route => route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(bookingData)
    }));
    await page.setContent(bookingHtml);
    await expect(page.locator("#guest-name")).toHaveText(`${testBooking.booking.firstname} ${testBooking.booking.lastname}`);
})

test("Mocked Api 500 -> UI error state", async({page})=>{
    await page.route("**/api/booking",(route => route.fulfill({
        status: 500,
        body:"Internal Server Error"
    })));
    await page.setContent(bookingHtml);

    await expect(page.locator("#error")).toHaveText("Failed: 500");
})