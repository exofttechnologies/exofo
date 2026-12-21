require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const { hashPassword } = require('../utils/auth');

const MONGODB_URI = process.env.MONGODB_URI;

const adminSeeds = [
  {
    username: 'exofoadmin',
    name: 'Exofo Admin',
    initials: 'EA',
    designation: 'Super Administrator',
    role: 'superadmin',
    password: process.env.ADMIN_EXOFOADMIN_PASSWORD,
  },
  {
    username: 'althaf',
    name: 'Althaf',
    initials: 'AL',
    designation: 'Administrator',
    role: 'admin',
    password: process.env.ADMIN_ALTHAF_PASSWORD,
  },
  {
    username: 'shacky',
    name: 'Shacky',
    initials: 'SH',
    designation: 'Administrator',
    role: 'admin',
    password: process.env.ADMIN_SHACKY_PASSWORD,
  },
];

async function seedAdmins() {
  if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI is missing. Add your MongoDB Atlas URI to server/.env and re-run.');
    process.exit(1);
  }

  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB.');

  let seeded = 0;
  for (const item of adminSeeds) {
    if (!item.password) {
      console.warn(`⚠️ Skipping "${item.username}" — password env variable is not set in server/.env.`);
      continue;
    }

    const passwordHash = hashPassword(item.password);
    await Admin.findOneAndUpdate(
      { username: item.username },
      {
        $set: {
          name: item.name,
          initials: item.initials,
          designation: item.designation,
          company: 'Exofo',
          role: item.role,
          passwordHash,
        },
        $setOnInsert: {
          email: '',
          phone: '',
          twoFactorEnabled: false,
          unreadNotifications: 0,
        },
      },
      { upsert: true, new: true }
    );

    console.log(`✅ Seeded admin "${item.username}" (password hashed with scrypt).`);
    seeded += 1;
  }

  console.log(`🎉 Done. Seeded ${seeded} admin account(s) in MongoDB.`);
  await mongoose.disconnect();
}

seedAdmins().catch((err) => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
