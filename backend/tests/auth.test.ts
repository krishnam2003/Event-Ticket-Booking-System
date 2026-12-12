import bcrypt from 'bcrypt';
import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../src/app';
import { userRepository } from '../src/repositories/user.repository';

jest.mock('../src/repositories/user.repository', () => ({
  userRepository: {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  },
}));

const mockedUserRepo = userRepository as jest.Mocked<typeof userRepository>;

describe('Authentication API (/api/auth)', () => {
  const sampleUserId = '11111111-1111-4111-8111-111111111111';
  const sampleAdminId = '22222222-2222-4222-8222-222222222222';
  const now = new Date('2026-12-11T10:00:00.000Z');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new USER, hashes password, never exposes passwordHash, and returns JWT', async () => {
      mockedUserRepo.findByEmail.mockResolvedValueOnce(null);
      mockedUserRepo.create.mockImplementationOnce(async (input) => ({
        id: sampleUserId,
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role ?? Role.USER,
        createdAt: now,
        updatedAt: now,
      }));

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'Alice@Example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toEqual(expect.any(String));
      expect(res.body.data.user).toMatchObject({
        id: sampleUserId,
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();

      expect(mockedUserRepo.create).toHaveBeenCalledTimes(1);
      const createArg = mockedUserRepo.create.mock.calls[0][0];
      expect(createArg.role).toBe(Role.USER);
      expect(createArg.passwordHash).not.toBe('Password123!');
      expect(await bcrypt.compare('Password123!', createArg.passwordHash)).toBe(true);
    });

    it('never assigns ADMIN privileges via public registration even if role is supplied', async () => {
      mockedUserRepo.findByEmail.mockResolvedValueOnce(null);
      mockedUserRepo.create.mockImplementationOnce(async (input) => ({
        id: sampleUserId,
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role ?? Role.USER,
        createdAt: now,
        updatedAt: now,
      }));

      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('USER');
      expect(mockedUserRepo.create.mock.calls[0][0].role).toBe(Role.USER);
    });

    it('rejects duplicate email registration with 409', async () => {
      mockedUserRepo.findByEmail.mockResolvedValueOnce({
        id: sampleUserId,
        name: 'Existing User',
        email: 'existing@example.com',
        passwordHash: 'hashed',
        role: Role.USER,
        createdAt: now,
        updatedAt: now,
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Duplicate User',
        email: 'existing@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('EMAIL_EXISTS');
      expect(mockedUserRepo.create).not.toHaveBeenCalled();
    });

    it('rejects invalid email format with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'not-an-email',
        password: 'Password123!',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('rejects weak password with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'weak',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with valid credentials and returns JWT + sanitized user', async () => {
      const passwordHash = await bcrypt.hash('StrongPass1!', 10);
      mockedUserRepo.findByEmail.mockResolvedValueOnce({
        id: sampleUserId,
        name: 'Alice Johnson',
        email: 'alice@example.com',
        passwordHash,
        role: Role.USER,
        createdAt: now,
        updatedAt: now,
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'Alice@Example.com',
        password: 'StrongPass1!',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toEqual(expect.any(String));
      expect(res.body.data.user).toMatchObject({
        id: sampleUserId,
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects incorrect password with 401', async () => {
      const passwordHash = await bcrypt.hash('StrongPass1!', 10);
      mockedUserRepo.findByEmail.mockResolvedValueOnce({
        id: sampleUserId,
        name: 'Alice Johnson',
        email: 'alice@example.com',
        passwordHash,
        role: Role.USER,
        createdAt: now,
        updatedAt: now,
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'WrongPassword1!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects nonexistent email with 401', async () => {
      mockedUserRepo.findByEmail.mockResolvedValueOnce(null);

      const res = await request(app).post('/api/auth/login').send({
        email: 'missing@example.com',
        password: 'StrongPass1!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns current user profile for valid bearer token', async () => {
      const passwordHash = await bcrypt.hash('AdminPass1!', 10);
      mockedUserRepo.findByEmail.mockResolvedValueOnce({
        id: sampleAdminId,
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash,
        role: Role.ADMIN,
        createdAt: now,
        updatedAt: now,
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'admin@example.com',
        password: 'AdminPass1!',
      });

      const token = loginRes.body.data.token as string;
      mockedUserRepo.findById.mockResolvedValueOnce({
        id: sampleAdminId,
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash,
        role: Role.ADMIN,
        createdAt: now,
        updatedAt: now,
      });

      const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user).toMatchObject({
        id: sampleAdminId,
        email: 'admin@example.com',
        role: 'ADMIN',
      });
      expect(meRes.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects missing Authorization header with 401', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid JWT token with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
