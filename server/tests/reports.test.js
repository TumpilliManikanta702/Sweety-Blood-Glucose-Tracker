require('dotenv').config();
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/database');

describe('Reports API', () => {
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
      email: 'reporta@example.com',
      password: 'Password123!',
    });
    tokenA = resA.body.data.token;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'User B',
      email: 'reportb@example.com',
      password: 'Password123!',
    });
    tokenB = resB.body.data.token;
  });

  afterAll(async () => {
    await db.pool.end();
  });

  test('calculates daily report with average rounded to 1 decimal', async () => {
    const date = '2026-03-15';
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: date, time_slot: 'Morning (fasting)', glucose_value: 100 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: date, time_slot: 'After breakfast', glucose_value: 141 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: date, time_slot: 'After lunch', glucose_value: 130 });

    // User B reading on same date should not affect User A
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ reading_date: date, time_slot: 'Morning (fasting)', glucose_value: 500 });

    const res = await request(app)
      .get(`/api/reports/daily?date=${date}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.highest).toBe(141);
    expect(res.body.data.lowest).toBe(100);
    expect(res.body.data.average).toBe(123.7);
    expect(res.body.data.totalReadings).toBe(3);
  });

  test('calculates month-to-date report inclusively', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: '2026-03-01', time_slot: 'Morning (fasting)', glucose_value: 90 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: '2026-03-15', time_slot: 'After lunch', glucose_value: 150 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: '2026-03-20', time_slot: 'After dinner', glucose_value: 200 });

    const res = await request(app)
      .get('/api/reports/month-to-date?date=2026-03-15')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.startDate).toBe('2026-03-01');
    expect(res.body.data.endDate).toBe('2026-03-15');
    expect(res.body.data.highest).toBe(150);
    expect(res.body.data.lowest).toBe(90);
    expect(res.body.data.average).toBe(120);
    expect(res.body.data.totalReadings).toBe(2);
  });

  test('calculates previous-month report including leap year February', async () => {
    // 2024 is a leap year (Feb has 29 days)
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: '2024-02-29', time_slot: 'Morning (fasting)', glucose_value: 112 });

    const res = await request(app)
      .get('/api/reports/monthly?date=2024-03-10')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.startDate).toBe('2024-02-01');
    expect(res.body.data.endDate).toBe('2024-02-29');
    expect(res.body.data.totalReadings).toBe(1);
    expect(res.body.data.highest).toBe(112);
  });

  test('calculates previous-month report across year boundary (Jan -> Dec)', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: '2025-12-31', time_slot: 'After dinner', glucose_value: 128 });

    const res = await request(app)
      .get('/api/reports/monthly?date=2026-01-15')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.startDate).toBe('2025-12-01');
    expect(res.body.data.endDate).toBe('2025-12-31');
    expect(res.body.data.totalReadings).toBe(1);
    expect(res.body.data.highest).toBe(128);
  });

  test('calculates previous-month report for non-leap year February', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: '2025-02-28', time_slot: 'Morning (fasting)', glucose_value: 104 });

    const res = await request(app)
      .get('/api/reports/monthly?date=2025-03-10')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.startDate).toBe('2025-02-01');
    expect(res.body.data.endDate).toBe('2025-02-28');
    expect(res.body.data.totalReadings).toBe(1);
    expect(res.body.data.highest).toBe(104);
  });

  test('returns empty state for reports with no readings', async () => {
    const res = await request(app)
      .get('/api/reports/daily?date=2026-01-10')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.totalReadings).toBe(0);
    expect(res.body.data.highest).toBeNull();
    expect(res.body.data.lowest).toBeNull();
    expect(res.body.data.average).toBeNull();
  });
});
