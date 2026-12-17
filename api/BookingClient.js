
export class BookingClient {
  constructor(request) {
    this.request = request;
  }

  // CREATE TOKEN
  async createToken(
    username = process.env.API_USERNAME,
    password = process.env.API_PASSWORD
  ) {
    return this.request.post("/auth", {
      data: { username, password },
    });
  }

  // CREATE BOOKING
  async createBooking(payload) {
    return this.request.post("/booking", {
      data: payload,
    });
  }

  // GET BOOKING
  async getBooking(id) {
    return this.request.get(`/booking/${id}`);
  }

  // FULL UPDATE
  async updateBooking(id, payload, token) {
    return this.request.put(`/booking/${id}`, {
      headers: {
        Cookie: `token=${token}`,
      },
      data: payload,
    });
  }

  // PARTIAL UPDATE
  async partialUpdateBooking(id, payload, token) {
    return this.request.patch(`/booking/${id}`, {
      headers: {
        Cookie: `token=${token}`,
      },
      data: payload,
    });
  }

  // DELETE BOOKING
  async deleteBooking(id, token) {
    return this.request.delete(`/booking/${id}`, {
      headers: {
        Cookie: `token=${token}`,
      },
    });
  }
}
