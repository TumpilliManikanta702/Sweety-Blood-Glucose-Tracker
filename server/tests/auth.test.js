require('dotenv').config();
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/database');

describe('Authentication API', () => {
  beforeAll(async () => {
    await db.initDatabase();
  });

  beforeEach(async () => {
    await db.query('DELETE FROM readings');
    await db.query('DELETE FROM users');
  });

  afterAll(async () => {
    await db.pool.end();
  });

  const testUser = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'Password123!',
  };

  test('registers a new user and hashes password', async () => {
    const res = await request(app).post('/api/auth/register').send(testUser);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe(testUser.email);
    expect(res.body.data.user.password_hash).toBeUndefined();

    const dbUser = await db.query('SELECT password_hash FROM users WHERE email = $1', [
      testUser.email,
    ]);
    expect(dbUser.rows[0].password_hash).not.toBe(testUser.password);
    expect(dbUser.rows[0].password_hash.startsWith('$2')).toBe(true);
  });

  test('rejects duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(testUser);
    const res = await request(app).post('/api/auth/register').send(testUser);

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('logs in an existing user with valid credentials', async () => {
    await request(app).post('/api/auth/register').send(testUser);

    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.password_hash).toBeUndefined();
  });

  test('rejects login with invalid password', async () => {
    await request(app).post('/api/auth/register').send(testUser);

    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: 'WrongPassword!',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('blocks protected route without token', async () => {
    const res = await request(app).get('/api/auth/profile');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('blocks protected route with invalid JWT', async () => {
    const res = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
