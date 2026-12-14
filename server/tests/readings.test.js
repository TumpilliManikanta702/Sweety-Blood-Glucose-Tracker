require('dotenv').config();
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/database');

function getToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTomorrow() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('Readings API', () => {
  let tokenA;
  let tokenB;

  beforeAll(async () => {
    await db.initDatabase();
  });

  beforeEach(async () => {
    await db.query('DELETE FROM readings');
    await db.query('DELETE FROM users');

    const resA = await request(app).post('/api/auth/register').send({
      name: 'User A',
      email: 'usera@example.com',
      password: 'Password123!',
    });
    tokenA = resA.body.data.token;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'Password123!',
    });
    tokenB = resB.body.data.token;
  });

  afterAll(async () => {
    await db.pool.end();
  });

  test('adds a valid reading', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
        glucose_value: 105,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.glucose_value).toBe(105);
  });

  test('rejects missing glucose value', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Please enter a glucose value.');
  });

  test('rejects glucose value below 40', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
        glucose_value: 39,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects glucose value of 0 with range error', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
        glucose_value: 0,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects glucose value above 600', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
        glucose_value: 601,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects glucose value of 0 with range error', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
        glucose_value: 0,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects decimal glucose value', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
        glucose_value: 110.5,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects glucose value of 0 with range error', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
        glucose_value: 0,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects invalid time slot', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Midnight snack',
        glucose_value: 110,
      });

    expect(res.statusCode).toBe(400);
  });

  test('rejects future date', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getTomorrow(),
        time_slot: 'Morning (fasting)',
        glucose_value: 110,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });

  test('rejects duplicate slot on the same date', async () => {
    const today = getToday();
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'After lunch',
        glucose_value: 130,
      });

    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'After lunch',
        glucose_value: 140,
      });

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe(
      'You already have an After lunch reading for this date.'
    );
  });

  test('allows up to 4 readings per day and rejects 5th', async () => {
    const today = getToday();
    const slots = [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner',
    ];

    for (const slot of slots) {
      const r = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ reading_date: today, time_slot: slot, glucose_value: 120 });
      expect(r.statusCode).toBe(201);
    }

    // 5th reading on the same day must be rejected
    const fifthRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        glucose_value: 125,
      });
    expect(fifthRes.statusCode).toBe(400);
    expect(fifthRes.body.message).toBe('You can add only 4 readings per day.');

    // Editing one of the 4 readings should succeed
    const listRes = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`);
    const firstId = listRes.body.data.readings[0].id;

    const editRes = await request(app)
      .put(`/api/readings/${firstId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        glucose_value: 115,
      });
    expect(editRes.statusCode).toBe(200);
    expect(editRes.body.data.glucose_value).toBe(115);
  });

  test('handles concurrent creates on the same date safely without exceeding 4', async () => {
    const today = getToday();
    const slots = [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner',
      'Morning (fasting)',
    ];

    const responses = await Promise.all(
      slots.map((slot, idx) =>
        request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${tokenA}`)
          .send({
            reading_date: today,
            time_slot: slot,
            glucose_value: 100 + idx,
          })
      )
    );

    const created = responses.filter((r) => r.statusCode === 201);
    const rejected = responses.filter((r) => r.statusCode >= 400);
    expect(created.length).toBe(4);
    expect(rejected.length).toBe(1);

    const listRes = await request(app)
      .get(`/api/readings?date=${today}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(listRes.body.data.readings.length).toBe(4);
  });

  test('rejects updating a reading to an already occupied slot', async () => {
    const today = getToday();
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        glucose_value: 100,
      });
    const second = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'After breakfast',
        glucose_value: 140,
      });

    const res = await request(app)
      .put(`/api/readings/${second.body.data.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        glucose_value: 135,
      });
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe(
      'You already have a Morning (fasting) reading for this date.'
    );
  });

  test('rejects invalid query date filter with 400', async () => {
    const res = await request(app)
      .get('/api/readings?date=not-a-date')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(400);
  });

  test('edits and deletes a reading', async () => {
    const today = getToday();
    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        glucose_value: 100,
      });
    const id = createRes.body.data.id;

    const updateRes = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: today,
        time_slot: 'After breakfast',
        glucose_value: 145,
      });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.glucose_value).toBe(145);

    const deleteRes = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleteRes.statusCode).toBe(200);
  });

  test('prevents user from accessing another user reading', async () => {
    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: getToday(),
        time_slot: 'Morning (fasting)',
        glucose_value: 100,
      });
    const id = createRes.body.data.id;

    const getRes = await request(app)
      .get(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getRes.statusCode).toBe(404);

    const delRes = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(delRes.statusCode).toBe(404);
  });
});
