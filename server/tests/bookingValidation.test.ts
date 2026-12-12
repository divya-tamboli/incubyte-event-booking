import { describe, expect, it } from "vitest";
import { validateTicketRequest } from "../src/utils/bookingValidation.ts";

describe("ticket availability", () => {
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
