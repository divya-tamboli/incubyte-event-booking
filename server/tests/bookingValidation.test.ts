import { describe, expect, it } from "vitest";
import { validateTicketRequest } from "../src/utils/bookingValidation.ts";

describe("booking validation", () => {
  it("accepts a positive whole ticket count within available seats", () => {
    expect(validateTicketRequest(2, 10)).toBeNull();
  });

  it("rejects zero and negative ticket counts", () => {
    expect(validateTicketRequest(0)).toBe("Tickets must be a positive whole number");
    expect(validateTicketRequest(-1)).toBe("Tickets must be a positive whole number");
  });

  it("rejects fractional and non-numeric ticket counts", () => {
    expect(validateTicketRequest(1.5)).toBe("Tickets must be a positive whole number");
    expect(validateTicketRequest("2")).toBe("Tickets must be a positive whole number");
  });

  it("rejects ticket counts greater than available capacity", () => {
    expect(validateTicketRequest(11, 10)).toBe("Insufficient seats available");
  });

  it("allows exactly the remaining seat count", () => {
    expect(validateTicketRequest(5, 5)).toBeNull();
  });

  it("allows one seat", () => {
    expect(validateTicketRequest(1, 1)).toBeNull();
  });

  it("rejects sold-out capacity", () => {
    expect(validateTicketRequest(1, 0)).toBe("Insufficient seats available");
  });
});
