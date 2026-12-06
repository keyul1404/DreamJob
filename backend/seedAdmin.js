// Run this once to create the first admin account:
//   node seedAdmin.js
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const email = process.env.ADMIN_EMAIL || "admin@dreamjob.com";
  const password = process.env.ADMIN_PASSWORD || "Admin@123";

  const existing = await User.findOne({ email });
  if (existing) {
    console.log("Admin already exists:", email);
    process.exit(0);
  }

  await User.create({
    name: "Dream Job Admin",
    email,
    password,
    role: "admin",
    isVerified: true,
  });

  console.log("Admin account created:");
  console.log("  email:", email);
  console.log("  password:", password);
  console.log("Change the password after first login.");
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
