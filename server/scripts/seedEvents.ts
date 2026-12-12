import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Event from "../src/models/Event.js";
import User from "../src/models/User.js";

const mongoUri = process.env.MONGO_URI || process.env.MONGO_URL;
if (!mongoUri) {
  throw new Error("MONGO_URI or MONGO_URL must be configured");
}

const seedEvents = [
  {
    eventCode: "EVT-CON-2027-01",
    name: "Future of AI Summit",
    venue: "Bengaluru Convention Centre",
    category: "conference" as const,
    date: new Date("2027-03-20T10:00:00.000Z"),
    price: 899,
    seatsAvailable: 120,
  },
  {
    eventCode: "EVT-CON-2027-02",
    name: "Indie Music Night",
    venue: "The Blue Room",
    category: "concert" as const,
    date: new Date("2027-04-18T19:30:00.000Z"),
    price: 1499,
    seatsAvailable: 75,
  },
  {
    eventCode: "EVT-SPT-2027-01",
    name: "City Marathon",
    venue: "Central Stadium",
    category: "sports" as const,
    date: new Date("2027-05-09T06:30:00.000Z"),
    price: 499,
    seatsAvailable: 300,
  },
  {
    eventCode: "EVT-THR-2027-01",
    name: "The Last Curtain",
    venue: "Grand Theatre",
    category: "theatre" as const,
    date: new Date("2027-06-12T18:00:00.000Z"),
    price: 1099,
    seatsAvailable: 95,
  },
];

try {
  await mongoose.connect(mongoUri);
  for (const event of seedEvents) {
    await Event.updateOne(
      { eventCode: event.eventCode.replace("EVT-", "SEATLY-") },
      { $set: { eventCode: event.eventCode } }
    );
  }
  let creator = await User.findOne().sort({ createdAt: 1 });
  if (!creator) {
    const unusableRandomPassword = randomBytes(32).toString("hex");
    creator = await User.create({
      name: "Eventora Event Catalogue",
      email: `catalogue-${randomBytes(8).toString("hex")}@example.invalid`,
      password: await bcrypt.hash(unusableRandomPassword, 12),
      role: "user",
    });
  }

  const results = await Event.bulkWrite(
    seedEvents.map((event) => ({
      updateOne: {
        filter: { eventCode: event.eventCode },
        update: { $setOnInsert: { ...event, createdBy: creator._id } },
        upsert: true,
      },
    }))
  );
  console.log(`Sample catalogue ready: ${results.upsertedCount} event(s) added.`);
} finally {
  await mongoose.disconnect();
}
