require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../src/config/database');

const DEMO_USER = {
  name: 'Alex Morgan',
  email: 'demo@sweety.app',
  password: 'SweetyDemo123!',
};

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function seed() {
  try {
    await db.initDatabase();

    let userResult = await db.query(
      'SELECT id, name, email FROM users WHERE email = $1',
      [DEMO_USER.email]
    );

    let userId;
    if (userResult.rows.length === 0) {
      const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
      const inserted = await db.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        [DEMO_USER.name, DEMO_USER.email, passwordHash]
      );
      userId = inserted.rows[0].id;
      console.log('Created demo user:', DEMO_USER.email);
    } else {
      userId = userResult.rows[0].id;
      console.log('Demo user already exists:', DEMO_USER.email);
    }

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(today.getDate() - 2);

    const prevMonthDate1 = new Date(today.getFullYear(), today.getMonth() - 1, 5);
    const prevMonthDate2 = new Date(today.getFullYear(), today.getMonth() - 1, 15);
    const prevMonthDate3 = new Date(today.getFullYear(), today.getMonth() - 1, 22);

    const sampleReadings = [
      // Today (3 slots, leaving After dinner open for demo)
      { date: formatDate(today), slot: 'Morning (fasting)', value: 104 },
      { date: formatDate(today), slot: 'After breakfast', value: 138 },
      { date: formatDate(today), slot: 'After lunch', value: 129 },

      // Yesterday (all 4 slots)
      { date: formatDate(yesterday), slot: 'Morning (fasting)', value: 98 },
      { date: formatDate(yesterday), slot: 'After breakfast', value: 142 },
      { date: formatDate(yesterday), slot: 'After lunch', value: 134 },
      { date: formatDate(yesterday), slot: 'After dinner', value: 118 },

      // Two days ago
      { date: formatDate(twoDaysAgo), slot: 'Morning (fasting)', value: 110 },
      { date: formatDate(twoDaysAgo), slot: 'After breakfast', value: 151 },
      { date: formatDate(twoDaysAgo), slot: 'After dinner', value: 124 },

      // Previous month
      { date: formatDate(prevMonthDate1), slot: 'Morning (fasting)', value: 102 },
      { date: formatDate(prevMonthDate1), slot: 'After lunch', value: 146 },
      { date: formatDate(prevMonthDate2), slot: 'Morning (fasting)', value: 95 },
      { date: formatDate(prevMonthDate2), slot: 'After breakfast', value: 132 },
      { date: formatDate(prevMonthDate2), slot: 'After dinner', value: 121 },
      { date: formatDate(prevMonthDate3), slot: 'Morning (fasting)', value: 108 },
      { date: formatDate(prevMonthDate3), slot: 'After lunch', value: 139 },
    ];

    let insertedCount = 0;
    for (const r of sampleReadings) {
      const res = await db.query(
        `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING
         RETURNING id`,
        [userId, r.date, r.slot, r.value]
      );
      if (res.rows.length > 0) {
        insertedCount += 1;
      }
    }

    console.log(`Seeded ${insertedCount} new readings.`);
    console.log('\n--- Demo Login Credentials ---');
    console.log(`Email:    ${DEMO_USER.email}`);
    console.log(`Password: ${DEMO_USER.password}`);
    console.log('------------------------------\n');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
}

seed();
