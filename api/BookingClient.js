import { BaseApiClient } from "./BookingApiClient";
export class BookingClient extends BaseApiClient {
  constructor(request) {
    super(request)
  }

  // CREATE TOKEN
  async createToken(
    username = process.env.API_USERNAME,
    password = process.env.API_PASSWORD
  ) {
    // return this.request.post("/auth", {
    //   data: { username, password },
    // });

     return this.sendRequest("POST","/auth", {
      data: { username, password },
    });
  }

  // CREATE BOOKING
  async createBooking(payload) {
    // return this.request.post("/booking", {
    //   data: payload,
    // });
    return this.sendRequest("POST","/booking",{data:payload});
  }

  // GET BOOKING
  async getBooking(id) {
    // return this.request.get(`/booking/${id}`);
    return this.sendRequest("GET",`/booking/${id}`);
  }

  // FULL UPDATE
  async updateBooking(id, payload, token) {
    // return this.request.put(`/booking/${id}`, {
    //   headers: {
    //     Cookie: `token=${token}`,
    //   },
    //   data: payload,
    // });
    return this.sendRequest("PUT",`/booking/${id}`, {
      headers: {
        Cookie: `token=${token}`,
      },
      data: payload,
    });
  }

  // PARTIAL UPDATE
  async partialUpdateBooking(id, payload, token) {
    // return this.request.patch(`/booking/${id}`, {
    //   headers: {
    //     Cookie: `token=${token}`,
    //   },
    //   data: payload,
    // });
   return this.sendRequest("PATCH",`/booking/${id}`, {
      headers: {
        Cookie: `token=${token}`,
      },
      data: payload,
    });
  }

  // DELETE BOOKING
  async deleteBooking(id, token) {
    // return this.request.delete(`/booking/${id}`, {
    //   headers: {
    //     Cookie: `token=${token}`,
    //   },
    // });

    return this.sendRequest("DELETE",`/booking/${id}`, {
      headers: {
        Cookie: `token=${token}`,
      },
    });
  }
}
