export const validateTicketRequest = (
  tickets: unknown,
  seatsAvailable: number
): string | null => {
  if (!Number.isInteger(tickets) || (tickets as number) < 1) {
    return "Tickets must be a positive whole number";
  }
  if ((tickets as number) > seatsAvailable) {
    return "Insufficient seats available";
  }
  return null;
};