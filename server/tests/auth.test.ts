import { describe, expect, it } from "vitest";
import { validateTicketRequest } from "../src/utils/bookingValidation.ts";

describe("booking validation", () => {
  it("accepts a positive whole ticket count within available seats", () => {
    expect(validateTicketRequest(2, 10)).toBeNull();
  });

  it("rejects zero and negative ticket counts", () => {
    expect(validateTicketRequest(0, 10)).toBe("Tickets must be a positive whole number");
    expect(validateTicketRequest(-1, 10)).toBe("Tickets must be a positive whole number");
  });

  it("rejects fractional and non-numeric ticket counts", () => {
    expect(validateTicketRequest(1.5, 10)).toBe("Tickets must be a positive whole number");
    expect(validateTicketRequest("2", 10)).toBe("Tickets must be a positive whole number");
  });

  it("rejects more tickets than seats available", () => {
    expect(validateTicketRequest(11, 10)).toBe("Insufficient seats available");
  });
});
