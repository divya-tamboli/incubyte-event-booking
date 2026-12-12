import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

const { eventModel } = vi.hoisted(() => ({
  eventModel: {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
  },
}));

vi.mock("../src/models/Event.js", () => ({ default: eventModel }));
vi.mock("../src/models/Booking.js", () => ({ default: {} }));

import app from "../src/app.js";

const secret = "event-api-test-secret";
const adminToken = () => jwt.sign({ id: "admin-1", role: "admin" }, secret);
const userToken = () => jwt.sign({ id: "user-1", role: "user" }, secret);

function validEvent(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: "EVT-TEST-1",
    name: "Test Event",
    venue: "Test Venue",
    category: "concert",
    date: new Date(Date.now() + 86_400_000).toISOString(),
    price: 100,
    seatsAvailable: 25,
    ...overrides,
  };
}

describe("event API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = secret;
  });

  it("requires authentication to list events", async () => {
    const response = await request(app).get("/api/events");
    expect(response.status).toBe(401);
  });

  it("lists upcoming events in date order", async () => {
    const events = [{ _id: "event-1" }];
    const sort = vi.fn().mockResolvedValue(events);
    eventModel.find.mockReturnValue({ sort });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(events);
    expect(eventModel.find).toHaveBeenCalledWith({ date: { $gt: expect.any(Date) } });
    expect(sort).toHaveBeenCalledWith({ date: 1 });
  });

  it("reports event-list database failures", async () => {
    eventModel.find.mockImplementation(() => { throw new Error("database unavailable"); });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Could not fetch events");
  });

  it("searches upcoming events using the supplied filters", async () => {
    const events = [{ _id: "event-1" }];
    const sort = vi.fn().mockResolvedValue(events);
    eventModel.find.mockReturnValue({ sort });

    const response = await request(app)
      .get("/api/events/search")
      .query({
        name: "music",
        venue: "hall",
        category: "concert",
        startDate: "2027-01-01",
        endDate: "2027-01-31",
        minPrice: "10",
        maxPrice: "200",
      })
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(events);
    expect(eventModel.find).toHaveBeenCalledWith(expect.objectContaining({
      name: { $regex: "music", $options: "i" },
      venue: { $regex: "hall", $options: "i" },
      category: "concert",
      price: { $gte: 10, $lte: 200 },
    }));
    expect(sort).toHaveBeenCalledWith({ date: 1 });
  });

  it("rejects malformed or reversed date ranges", async () => {
    const malformed = await request(app)
      .get("/api/events/search")
      .query({ startDate: "not-a-date" })
      .set("Authorization", `Bearer ${userToken()}`);
    expect(malformed.status).toBe(400);

    const reversed = await request(app)
      .get("/api/events/search")
      .query({ startDate: "2027-02-01", endDate: "2027-01-01" })
      .set("Authorization", `Bearer ${userToken()}`);
    expect(reversed.status).toBe(400);
    expect(eventModel.find).not.toHaveBeenCalled();
  });

  it("rejects invalid price ranges", async () => {
    const negative = await request(app)
      .get("/api/events/search")
      .query({ minPrice: "-1" })
      .set("Authorization", `Bearer ${userToken()}`);
    expect(negative.status).toBe(400);

    const reversed = await request(app)
      .get("/api/events/search")
      .query({ minPrice: "20", maxPrice: "10" })
      .set("Authorization", `Bearer ${userToken()}`);
    expect(reversed.status).toBe(400);
  });

  it("reports event-search database failures", async () => {
    eventModel.find.mockImplementation(() => { throw new Error("database unavailable"); });

    const response = await request(app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Search failed");
  });

  it("restricts event creation to admins", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken()}`)
      .send(validEvent());

    expect(response.status).toBe(403);
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it("validates required fields, date, price, seats, and category on creation", async () => {
    const cases = [
      [{}, "All fields are required"],
      [validEvent({ date: new Date(Date.now() - 60_000).toISOString() }), "Event date must be in the future"],
      [validEvent({ price: -1 }), "Price must be zero or greater"],
      [validEvent({ seatsAvailable: 1.5 }), "Seats available must be a non-negative whole number"],
      [validEvent({ category: "other" }), "Invalid event category"],
    ];

    for (const [body, message] of cases) {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken()}`)
        .send(body);
      expect(response.status).toBe(400);
      expect(response.body.message).toBe(message);
    }
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it("rejects an event code that already exists", async () => {
    eventModel.findOne.mockResolvedValue({ _id: "existing-event" });

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send(validEvent());

    expect(response.status).toBe(409);
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it("creates an event with the authenticated admin as creator", async () => {
    const event = { _id: "event-1", ...validEvent() };
    eventModel.findOne.mockResolvedValue(null);
    eventModel.create.mockResolvedValue(event);

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send(validEvent());

    expect(response.status).toBe(201);
    expect(eventModel.create).toHaveBeenCalledWith(expect.objectContaining({
      eventCode: "EVT-TEST-1",
      createdBy: "admin-1",
    }));
    expect(response.body.event._id).toBe("event-1");
  });

  it("returns a conflict if an event-code insert races the unique index", async () => {
    eventModel.findOne.mockResolvedValue(null);
    eventModel.create.mockRejectedValue({ code: 11000 });

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send(validEvent());

    expect(response.status).toBe(409);
  });

  it("reports unexpected event-creation failures", async () => {
    eventModel.findOne.mockRejectedValue(new Error("database unavailable"));

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send(validEvent());

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Could not create event");
  });

  it("rejects empty or invalid event updates", async () => {
    const cases = [
      [{}, "At least one event field is required"],
      [{ price: -1 }, "Price must be zero or greater"],
      [{ seatsAvailable: 1.5 }, "Seats available must be a non-negative whole number"],
      [{ category: "other" }, "Invalid event category"],
      [{ date: "invalid-date" }, "Event date must be in the future"],
    ];

    for (const [body, message] of cases) {
      const response = await request(app)
        .put("/api/events/event-1")
        .set("Authorization", `Bearer ${adminToken()}`)
        .send(body);
      expect(response.status).toBe(400);
      expect(response.body.message).toBe(message);
    }
    expect(eventModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it("rejects duplicate event codes when updating", async () => {
    eventModel.findOne.mockResolvedValue({ _id: "other-event" });

    const response = await request(app)
      .put("/api/events/event-1")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ eventCode: "DUPLICATE" });

    expect(response.status).toBe(409);
    expect(eventModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it("updates an event and returns not-found for an unknown event", async () => {
    eventModel.findByIdAndUpdate.mockResolvedValueOnce(null).mockResolvedValueOnce({
      _id: "event-1",
      name: "Updated event",
    });

    const missing = await request(app)
      .put("/api/events/missing")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Updated event" });
    expect(missing.status).toBe(404);

    const updated = await request(app)
      .put("/api/events/event-1")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Updated event" });
    expect(updated.status).toBe(200);
    expect(updated.body.event.name).toBe("Updated event");
  });

  it("returns a conflict for a duplicate-key error during event update", async () => {
    eventModel.findByIdAndUpdate.mockRejectedValue({ code: 11000 });

    const response = await request(app)
      .put("/api/events/event-1")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Changed name" });

    expect(response.status).toBe(409);
  });

  it("reports unexpected event-update failures", async () => {
    eventModel.findByIdAndUpdate.mockRejectedValue(new Error("database unavailable"));

    const response = await request(app)
      .put("/api/events/event-1")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Changed name" });

    expect(response.status).toBe(400);
  });

  it("deletes an event, reports missing events, and handles database errors", async () => {
    eventModel.findByIdAndDelete
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ _id: "event-1" })
      .mockRejectedValueOnce(new Error("database unavailable"));

    const missing = await request(app)
      .delete("/api/events/missing")
      .set("Authorization", `Bearer ${adminToken()}`);
    expect(missing.status).toBe(404);

    const deleted = await request(app)
      .delete("/api/events/event-1")
      .set("Authorization", `Bearer ${adminToken()}`);
    expect(deleted.status).toBe(200);

    const failure = await request(app)
      .delete("/api/events/event-1")
      .set("Authorization", `Bearer ${adminToken()}`);
    expect(failure.status).toBe(500);
  });
});
