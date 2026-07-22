import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

describe('GET /api/v1/admin/activity', () => {
  let adminToken: string;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@chefondemand.com', password: 'Admin@123' });
    adminToken = res.body.data.accessToken;
  });

  it('respects the limit query param instead of returning the full table', async () => {
    const res = await request(app)
      .get('/api/v1/admin/activity?limit=3')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(3);
  });

  it('rejects non-admin callers', async () => {
    const res = await request(app).get('/api/v1/admin/activity?limit=3');
    expect(res.status).toBe(401);
  });
});
