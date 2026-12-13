require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const OFFICERS = [
  { name: 'RB Officer 1', email: 'rb1@aicte.demo', bureau: 'RB' },
  { name: 'RB Officer 2', email: 'rb2@aicte.demo', bureau: 'RB' },
  { name: 'RB Officer 3', email: 'rb3@aicte.demo', bureau: 'RB' },
  { name: 'PGRC Officer 1', email: 'pgrc1@aicte.demo', bureau: 'PGRC' },
  { name: 'PGRC Officer 2', email: 'pgrc2@aicte.demo', bureau: 'PGRC' },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  for (const o of OFFICERS) {
    if (await User.findOne({ email: o.email })) {
      console.log('Exists :', o.email);
    } else {
      await User.create({ ...o, passwordHash, role: 'officer' });
      console.log('Created:', o.email);
    }
  }

  await mongoose.disconnect();
})();
