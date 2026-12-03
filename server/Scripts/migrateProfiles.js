import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Profile from "../models/Profile.js";

async function migrate() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected");

  const users = await User.collection.find({}).toArray();
  let created = 0;
  let skipped = 0;

  for (const u of users) {
    const exists = await Profile.exists({ user: u._id });
    if (exists) {
      skipped++;
      continue;
    }
    await Profile.create({
      user: u._id,
      phone: u.phone || "",
      faculty: u.faculty || "",
      bio: u.bio || "",
      avatar: u.avatar || "",
    });
    created++;
  }

  console.log(`Created ${created}, skipped ${skipped}`);

  const fields = { phone: "", bio: "", faculty: "", avatar: "" };
  await User.collection.updateMany({}, { $unset: fields });
  console.log("Old fields removed from users");

  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});