import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "./db.js";
import User from "./models/User.js";
import mongoose from "mongoose";

async function main() {
  await connectDB();

  const name = process.env.SEED_ADMIN_NAME || "Admin";
  const phone = process.env.SEED_ADMIN_PHONE;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!phone || !password) {
    console.error("Set SEED_ADMIN_PHONE and SEED_ADMIN_PASSWORD in server/.env before seeding.");
    process.exit(1);
  }
  if (!/^\d{6}$/.test(password)) {
    console.error("SEED_ADMIN_PASSWORD must be exactly 6 digits.");
    process.exit(1);
  }

  const existing = await User.findOne({ phone });
  if (existing) {
    console.log(`Admin with phone ${phone} already exists (id: ${existing._id}). Nothing to do.`);
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await User.create({ name, phone, passwordHash, role: "admin" });
    console.log(`Created admin "${name}" with phone ${phone} (id: ${admin._id}).`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
