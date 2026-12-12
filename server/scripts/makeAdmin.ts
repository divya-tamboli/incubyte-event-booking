import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/User.js";

const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== "--email" || !args[1]?.trim()) {
  throw new Error("Usage: npm run make-admin -- --email your@email.com");
}

const email = args[1].trim().toLowerCase();
const mongoUri = process.env.MONGO_URI || process.env.MONGO_URL;
if (!mongoUri) {
  throw new Error("MONGO_URI or MONGO_URL must be configured");
}

try {
  await mongoose.connect(mongoUri);
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error(`No account found for ${email}. Register that account first.`);
  }

  if (user.role === "admin") {
    console.log(`${email} already has the admin role.`);
  } else {
    user.role = "admin";
    await user.save();
    console.log(`Admin role granted to ${email}. Log out and back in to refresh access.`);
  }
} finally {
  await mongoose.disconnect();
}
