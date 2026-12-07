const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const pool = require('../src/config/db');
const generateToken = require('../src/utils/generateToken');
const errorMiddleware = require('../src/middleware/errorMiddleware');

describe('App Endpoints', () => {
  // Close database connection after all tests to prevent Jest from hanging
  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('GET /api/health', () => {
    it('returns a healthy status when the database is connected', async () => {
      jest.spyOn(pool, 'query').mockResolvedValue([]);

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: 'Server is healthy',
        database: 'connected'
      });
    });

    it('returns a disconnected status when the database query fails', async () => {
      jest.spyOn(pool, 'query').mockRejectedValue(new Error('database unavailable'));

      const res = await request(app).get('/api/health');

      expect(res.statusCode).toBe(500);
      expect(res.body).toEqual({
        success: false,
        message: 'Server is running but database is disconnected',
        database: 'disconnected'
      });
    });
  });

  describe('JWT configuration', () => {
    it('does not issue tokens when JWT_SECRET is missing', () => {
      const originalSecret = process.env.JWT_SECRET;
      delete process.env.JWT_SECRET;

      expect(() => generateToken(1, 'STUDENT')).toThrow('JWT_SECRET must be configured');

      if (originalSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = originalSecret;
    });

    it.each(['BearerXYZ invalid', 'Bearer invalid extra', 'Basic invalid'])('rejects malformed authorization header: %s', async (authorization) => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', authorization);

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Unauthorized');
    });

    it.each([
      [{ id: 0, role: 'ADMIN' }],
      [{ id: 1, role: 'UNKNOWN' }],
      [{ role: 'STUDENT' }],
    ])('rejects signed tokens with invalid claims: %o', async (claims) => {
      const token = jwt.sign(claims, process.env.JWT_SECRET);
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${token}`);

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Unauthorized');
    });
  });

  describe('Error handling', () => {
    it('hides internal error details in production', () => {
      const originalEnvironment = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      const response = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const logger = jest.spyOn(console, 'error').mockImplementation(() => {});

      errorMiddleware(new Error('database credentials leaked'), {}, response, jest.fn());

      expect(response.status).toHaveBeenCalledWith(500);
      expect(response.json).toHaveBeenCalledWith({ success: false, message: 'Internal Server Error' });
      logger.mockRestore();
      if (originalEnvironment === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalEnvironment;
    });

    it('preserves standard framework HTTP statuses', () => {
      const response = { status: jest.fn().mockReturnThis(), json: jest.fn() };
      const logger = jest.spyOn(console, 'error').mockImplementation(() => {});

      errorMiddleware(Object.assign(new Error('Payload too large'), { status: 413 }), {}, response, jest.fn());

      expect(response.status).toHaveBeenCalledWith(413);
      logger.mockRestore();
    });
  });

  it('rejects request bodies larger than the configured limit', async () => {
    const response = await request(app)
      .post('/api/auth/student/register')
      .send({ name: 'x'.repeat(65 * 1024) });

    expect(response.statusCode).toBe(413);
  });

  it('trims registration names and stores email addresses in lowercase', async () => {
    const email = `  Student-${Date.now()}@EXAMPLE.COM  `;
    const response = await request(app)
      .post('/api/auth/student/register')
      .send({ name: '  Exam Student  ', email, password: 'password123' });

    expect(response.statusCode).toBe(201);
    const [students] = await pool.query('SELECT name, email FROM student WHERE email = ?', [email.trim().toLowerCase()]);
    expect(students[0]).toEqual({ name: 'Exam Student', email: email.trim().toLowerCase() });
  });

  it.each([
    { name: 'x'.repeat(256), email: 'student@example.com', password: 'password123' },
    { name: 'Student', email: 'not-an-email', password: 'password123' },
    { name: 'Student', email: 'student@example.com', password: 'password123', phone: 'x'.repeat(51) },
    { name: 'Student', email: 'student@example.com', password: 'password123', gender: 1 },
  ])('rejects invalid registration details: %o', async (body) => {
    const response = await request(app).post('/api/auth/student/register').send(body);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe('Provide valid registration details');
  });

  it.each(['short', 'x'.repeat(73), '😀'.repeat(19)])('rejects passwords outside bcrypt limits', async (password) => {
    const response = await request(app)
      .post('/api/auth/student/register')
      .send({ name: 'Student', email: 'student@example.com', password });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe('Password must be at least 8 characters and no more than 72 bytes');
  });

  describe('404 Route', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/unknown-route');
      
      expect(res.statusCode).toEqual(404);
      expect(res.body).toHaveProperty('success', false);
      expect(res.body).toHaveProperty('message', 'Route not found');
    });
  });
});
