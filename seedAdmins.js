require('dotenv').config();
const dns = require('dns');
const mongoose = require('mongoose');
const Admin = require('./src/models/Admin');

if (dns.getServers().every((s) => s === '127.0.0.1' || s === '::1')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const adminSeeds = [
  {
    username: 'shacky',
    email: 'shacky@exofo.internal',
    name: 'Shacky',
    designation: 'Administrator',
    role: 'superadmin',
    password: process.env.ADMIN_SHACKY_PASSWORD,
  },
  {
    username: 'althaf',
    email: 'althaf@exofo.internal',
    name: 'Althaf',
    designation: 'Administrator',
    role: 'admin',
    password: process.env.ADMIN_ALTHAF_PASSWORD,
  },
  {
    username: 'exofo',
    email: 'exofo@exofo.internal',
    name: 'Exofo Admin',
    designation: 'Super Administrator',
    role: 'superadmin',
    password: process.env.ADMIN_EXOFO_PASSWORD,
  },
];

async function seedAdmins() {
  if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI is missing in exofo-backend/.env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB.');

  let seeded = 0;
  for (const item of adminSeeds) {
    if (!item.password) {
      console.warn(`⚠️ Skipping "${item.username}" — password env var not set.`);
      continue;
    }

    let admin = await Admin.findOne({ email: item.email }).select('+password');
    if (admin) {
      admin.username = item.username;
      admin.name = item.name;
      admin.designation = item.designation;
      admin.company = 'Exofo';
      admin.role = item.role;
      admin.isActive = true;
      admin.password = item.password; // hashed by Admin pre-save hook (bcryptjs)
      await admin.save();
    } else {
      admin = await Admin.create({
        username: item.username,
        name: item.name,
        email: item.email,
        password: item.password,
        designation: item.designation,
        company: 'Exofo',
        role: item.role,
        isActive: true,
      });
    }

    // Ensure username is set and remove legacy scrypt passwordHash field if present
    await Admin.collection.updateOne(
      { _id: admin._id },
      { $set: { username: item.username }, $unset: { passwordHash: 1 } }
    );

    console.log(`✅ Seeded admin "${item.username}" (${item.email}) with bcrypt.`);
    seeded += 1;
  }

  console.log(`🎉 Done. Seeded ${seeded} admin account(s) in MongoDB.`);
  await mongoose.disconnect();
}

seedAdmins().catch((err) => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
