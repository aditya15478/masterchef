import request from 'supertest';
import { Role } from '@prisma/client';
import { createApp } from '../app';
import { createTestUser, deleteTestUser } from './testUtils';

const app = createApp();

describe('Auth flows', () => {
  let testUser: Awaited<ReturnType<typeof createTestUser>>;

  beforeAll(async () => {
    testUser = await createTestUser({
      name: 'Test Auth User',
      email: `test-auth-${Date.now()}@example.com`,
      role: Role.USER,
      password: 'OriginalPass1!',
    });
  });

  afterAll(async () => {
    await deleteTestUser(testUser.user.id);
  });

  describe('POST /api/v1/auth/login', () => {
    it('logs in successfully with correct credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testUser.user.email, password: testUser.password });
      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeTruthy();
      expect(res.body.data.user.email).toBe(testUser.user.email);
    });

    it('returns a specific, non-generic message for a wrong password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testUser.user.email, password: 'WrongPassword1!' });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/invalid/i);
    });
  });

  describe('POST /api/v1/auth/change-password', () => {
    it('rejects the wrong current password', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testUser.user.email, password: testUser.password });
      const token = loginRes.body.data.accessToken as string;

      const res = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          oldPassword: 'NotTheRealPassword1!',
          newPassword: 'BrandNewPass1!',
          confirmPassword: 'BrandNewPass1!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('changes the password on the happy path, and the new password logs in', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testUser.user.email, password: testUser.password });
      const token = loginRes.body.data.accessToken as string;

      const changeRes = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          oldPassword: testUser.password,
          newPassword: 'BrandNewPass1!',
          confirmPassword: 'BrandNewPass1!',
        });
      expect(changeRes.status).toBe(200);

      const newLoginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testUser.user.email, password: 'BrandNewPass1!' });
      expect(newLoginRes.status).toBe(200);
    });
  });
});
