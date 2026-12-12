import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";

const { userModel } = vi.hoisted(() => ({
  userModel: {
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock("../src/models/User.js", () => ({ default: userModel }));

import app from "../src/app.js";

describe("authentication API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = "auth-api-test-secret";
  });

  it("rejects registration with missing fields", async () => {
    const response = await request(app).post("/api/auth/register").send({ email: "person@example.com" });

    expect(response.status).toBe(400);
    expect(userModel.create).not.toHaveBeenCalled();
  });

  it("rejects passwords shorter than eight characters", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: "person@example.com",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(userModel.findOne).not.toHaveBeenCalled();
  });

  it("normalizes registration values and never returns the password", async () => {
    userModel.findOne.mockResolvedValue(null);
    userModel.create.mockImplementation(async (values) => ({
      ...values,
      _id: "user-1",
      role: "user",
    }));

    const response = await request(app).post("/api/auth/register").send({
      name: "  Test User  ",
      email: " PERSON@EXAMPLE.COM ",
      password: "a-secure-password",
    });

    expect(response.status).toBe(201);
    expect(userModel.findOne).toHaveBeenCalledWith({ email: "person@example.com" });
    expect(userModel.create).toHaveBeenCalledWith(expect.objectContaining({
      name: "Test User",
      email: "person@example.com",
    }));
    expect(response.body.user).toEqual({
      id: "user-1",
      name: "Test User",
      email: "person@example.com",
      role: "user",
    });
    expect(response.body.user).not.toHaveProperty("password");
  });

  it("returns a conflict when the email already exists", async () => {
    userModel.findOne.mockResolvedValue({ _id: "existing-user" });

    const response = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: "person@example.com",
      password: "a-secure-password",
    });

    expect(response.status).toBe(409);
    expect(userModel.create).not.toHaveBeenCalled();
  });

  it("returns a conflict if a duplicate email races the database unique index", async () => {
    userModel.findOne.mockResolvedValue(null);
    userModel.create.mockRejectedValue({ code: 11000 });

    const response = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: "person@example.com",
      password: "a-secure-password",
    });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Email already registered");
  });

  it("rejects login when the account does not exist", async () => {
    userModel.findOne.mockResolvedValueOnce(null);
    const invalid = await request(app).post("/api/auth/login").send({
      email: "person@example.com",
      password: "wrong-password",
    });
    expect(invalid.status).toBe(401);
  });

  it("returns a JWT for valid credentials", async () => {
    const hashedPassword = await bcrypt.hash("correct-password", 4);
    userModel.findOne.mockResolvedValueOnce({
      _id: "user-1",
      name: "Test User",
      email: "person@example.com",
      password: hashedPassword,
      role: "user",
    });

    const response = await request(app).post("/api/auth/login").send({
      email: "person@example.com",
      password: "correct-password",
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toEqual({
      id: "user-1",
      name: "Test User",
      email: "person@example.com",
      role: "user",
    });
  });
});
