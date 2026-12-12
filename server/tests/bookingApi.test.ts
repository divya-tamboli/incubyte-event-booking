import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

const { eventModel, bookingModel } = vi.hoisted(() => ({
  eventModel: {
    findOneAndUpdate: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
  },
  bookingModel: {
    create: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}));

vi.mock("../src/models/Event.js", () => ({ default: eventModel }));
vi.mock("../src/models/Booking.js", () => ({ default: bookingModel }));

import app from "../src/app.js";

const secret = "booking-api-test-secret";
const userToken = () => jwt.sign({ id: "user-1", role: "user" }, secret);
const adminToken = () => jwt.sign({ id: "admin-1", role: "admin" }, secret);
const futureEvent = {
  _id: "event-1",
  price: 25,
  date: new Date(Date.now() + 86_400_000),
};

function populatedBookingQuery(value: unknown) {
  return { populate: vi.fn().mockResolvedValue(value) };
}

describe("booking API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = secret;
  });

  it("rejects invalid ticket counts before reserving seats", async () => {
    for (const tickets of [0, -1, 1.5, "2"]) {
      const response = await request(app)
        .post("/api/events/event-1/book")
        .set("Authorization", `Bearer ${userToken()}`)
        .send({ tickets });
      expect(response.status).toBe(400);
    }
    expect(eventModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("atomically reserves the requested seats and stores a booking total", async () => {
    eventModel.findOneAndUpdate.mockResolvedValue({ ...futureEvent, seatsAvailable: 3 });
    bookingModel.create.mockResolvedValue({ _id: "booking-1" });

    const response = await request(app)
      .post("/api/events/event-1/book")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(eventModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: "event-1",
        date: { $gt: expect.any(Date) },
        seatsAvailable: { $gte: 2 },
      }),
      { $inc: { seatsAvailable: -2 } },
      { new: true },
    );
    expect(bookingModel.create).toHaveBeenCalledWith({
      user: "user-1",
      event: "event-1",
      tickets: 2,
      totalPrice: 50,
      status: "confirmed",
    });
  });

  it("rejects bookings when an event is past or lacks enough seats", async () => {
    eventModel.findOneAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .post("/api/events/event-1/book")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
    expect(bookingModel.create).not.toHaveBeenCalled();
  });

  it("restores reserved seats when booking persistence fails", async () => {
    eventModel.findOneAndUpdate.mockResolvedValue(futureEvent);
    bookingModel.create.mockRejectedValue(new Error("booking write failed"));
    eventModel.findByIdAndUpdate.mockResolvedValue(futureEvent);

    const response = await request(app)
      .post("/api/events/event-1/book")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(500);
    expect(eventModel.findByIdAndUpdate).toHaveBeenCalledWith("event-1", {
      $inc: { seatsAvailable: 3 },
    });
  });

  it("lists only the authenticated user's bookings", async () => {
    const bookings = [{ _id: "booking-1" }];
    const sort = vi.fn().mockResolvedValue(bookings);
    const populate = vi.fn().mockReturnValue({ sort });
    bookingModel.find.mockReturnValue({ populate });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(bookings);
    expect(bookingModel.find).toHaveBeenCalledWith({ user: "user-1" });
    expect(populate).toHaveBeenCalledWith("event");
    expect(sort).toHaveBeenCalledWith({ bookedAt: -1 });
  });

  it("reports booking-list database failures", async () => {
    bookingModel.find.mockImplementation(() => { throw new Error("database unavailable"); });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(500);
  });

  it("cannot cancel a booking that is missing or belongs to another user", async () => {
    bookingModel.findOne.mockReturnValue(populatedBookingQuery(null));

    const response = await request(app)
      .post("/api/bookings/booking-1/cancel")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(404);
    expect(bookingModel.findOne).toHaveBeenCalledWith({
      _id: "booking-1",
      user: "user-1",
      status: "confirmed",
    });
    expect(eventModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it("rejects cancellation after the event starts", async () => {
    const booking = { _id: "booking-1", event: "event-1", tickets: 2 };
    bookingModel.findOne.mockReturnValue(populatedBookingQuery(booking));
    eventModel.findById.mockResolvedValue({
      ...futureEvent,
      date: new Date(Date.now() - 60_000),
    });

    const response = await request(app)
      .post("/api/bookings/booking-1/cancel")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(400);
    expect(bookingModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("marks a booking cancelled once and restores its seats", async () => {
    const booking = { _id: "booking-1", event: "event-1", tickets: 2 };
    bookingModel.findOne.mockReturnValue(populatedBookingQuery(booking));
    eventModel.findById.mockResolvedValue(futureEvent);
    bookingModel.findOneAndUpdate.mockResolvedValue({ ...booking, status: "cancelled" });
    eventModel.findByIdAndUpdate.mockResolvedValue(futureEvent);

    const response = await request(app)
      .post("/api/bookings/booking-1/cancel")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(200);
    expect(bookingModel.findOneAndUpdate).toHaveBeenCalledWith({
      _id: "booking-1",
      user: "user-1",
      status: "confirmed",
    }, { status: "cancelled" }, { new: true });
    expect(eventModel.findByIdAndUpdate).toHaveBeenCalledWith("event-1", {
      $inc: { seatsAvailable: 2 },
    });
  });

  it("returns a conflict if another request cancels the booking first", async () => {
    const booking = { _id: "booking-1", event: "event-1", tickets: 2 };
    bookingModel.findOne.mockReturnValue(populatedBookingQuery(booking));
    eventModel.findById.mockResolvedValue(futureEvent);
    bookingModel.findOneAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .post("/api/bookings/booking-1/cancel")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(409);
    expect(eventModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it("restricts adding seats to admins and accepts positive integer amounts", async () => {
    const forbidden = await request(app)
      .post("/api/events/event-1/add-seats")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ seats: 5 });
    expect(forbidden.status).toBe(403);

    const invalid = await request(app)
      .post("/api/events/event-1/add-seats")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ seats: 0 });
    expect(invalid.status).toBe(400);

    eventModel.findByIdAndUpdate.mockResolvedValue({ ...futureEvent, seatsAvailable: 5 });
    const added = await request(app)
      .post("/api/events/event-1/add-seats")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ seats: 5 });
    expect(added.status).toBe(200);
    expect(eventModel.findByIdAndUpdate).toHaveBeenCalledWith(
      "event-1",
      { $inc: { seatsAvailable: 5 } },
      { new: true },
    );
  });

  it("reports missing events and database failures when adding seats", async () => {
    eventModel.findByIdAndUpdate
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error("database unavailable"));

    const missing = await request(app)
      .post("/api/events/event-1/add-seats")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ seats: 4 });
    expect(missing.status).toBe(404);

    const failure = await request(app)
      .post("/api/events/event-1/add-seats")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ seats: 4 });
    expect(failure.status).toBe(500);
  });
});
