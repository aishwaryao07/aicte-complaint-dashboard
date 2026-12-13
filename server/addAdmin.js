require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

// Usage: node addAdmin.js "Full Name" email@example.com "StrongPassword"
const [name, email, password] = process.argv.slice(2);

(async () => {
  if (!name || !email || !password) {
    console.log('Usage: node addAdmin.js "<name>" <email> "<password>"');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  if (await User.findOne({ email })) {
    console.log('That email already exists');
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({ name, email, passwordHash, role: 'admin' });
    console.log(`Created admin ${name}`);
  }
  await mongoose.disconnect();
})();
