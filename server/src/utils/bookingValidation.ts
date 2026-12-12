export const validateTicketRequest = (
  tickets: unknown,
  seatsAvailable?: number
): string | null => {
  if (typeof tickets !== "number" || !Number.isInteger(tickets) || tickets < 1) {
    return "Tickets must be a positive whole number";
  }
  if (seatsAvailable !== undefined && tickets > seatsAvailable) {
    return "Insufficient seats available";
  }
  return null;
};