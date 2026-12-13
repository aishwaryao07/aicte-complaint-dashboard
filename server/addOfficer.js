require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

// Usage: node addOfficer.js "RB Officer 3" rb3@aicte.demo RB Demo@1234
const [name, email, bureau, password] = process.argv.slice(2);

(async () => {
  if (!name || !email || !bureau || !password) {
    console.log('Usage: node addOfficer.js "<name>" <email> <bureau> <password>');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  if (await User.findOne({ email })) {
    console.log('That email already exists');
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({ name, email, passwordHash, role: 'officer', bureau });
    console.log(`Created ${name} (${bureau})`);
  }
  await mongoose.disconnect();
})();