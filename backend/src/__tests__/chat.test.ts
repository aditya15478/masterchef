import request from 'supertest';
import { Role, BookingStatus } from '@prisma/client';
import { createApp } from '../app';
import { prisma } from '@config/database';
import { createTestUser, deleteTestUser } from './testUtils';

const app = createApp();

describe('Chat endpoints (GET/POST/PATCH /api/v1/chat/booking/:id)', () => {
  let customer: Awaited<ReturnType<typeof createTestUser>>;
  let chef: Awaited<ReturnType<typeof createTestUser>>;
  let requestId: string;
  let bookingId: string;
  let customerToken: string;
  let chefToken: string;

  beforeAll(async () => {
    const suffix = Date.now();
    customer = await createTestUser({
      name: 'Chat Test Customer',
      email: `test-chat-customer-${suffix}@example.com`,
      role: Role.USER,
    });
    chef = await createTestUser({
      name: 'Chat Test Chef',
      email: `test-chat-chef-${suffix}@example.com`,
      role: Role.CHEF,
    });

    const req = await prisma.request.create({
      data: {
        userId: customer.user.id,
        dishName: 'Chat Test Dish',
        cuisine: 'Indian',
        peopleCount: 2,
        date: new Date('2027-01-01T12:00:00.000Z'),
        time: '12:00',
        budget: 500,
        isDirectBooking: true,
      },
    });
    requestId = req.id;

    const booking = await prisma.booking.create({
      data: {
        requestId: req.id,
        userId: customer.user.id,
        chefId: chef.user.id,
        agreedPrice: 500,
        bookingStatus: BookingStatus.ACCEPTED,
      },
    });
    bookingId = booking.id;

    const customerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: customer.user.email, password: customer.password });
    customerToken = customerLogin.body.data.accessToken;

    const chefLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: chef.user.email, password: chef.password });
    chefToken = chefLogin.body.data.accessToken;
  });

  afterAll(async () => {
    await prisma.chatMessage.deleteMany({ where: { bookingId } });
    await prisma.booking.delete({ where: { id: bookingId } }).catch(() => undefined);
    await prisma.request.delete({ where: { id: requestId } }).catch(() => undefined);
    await deleteTestUser(customer.user.id);
    await deleteTestUser(chef.user.id);
  });

  it('sends a message from the customer to the chef', async () => {
    const res = await request(app)
      .post(`/api/v1/chat/booking/${bookingId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ receiverId: chef.user.id, message: 'Running 10 minutes late' });

    expect(res.status).toBe(201);
    expect(res.body.data.message).toBe('Running 10 minutes late');
  });

  it('fetches the message history for a participant', async () => {
    const res = await request(app)
      .get(`/api/v1/chat/booking/${bookingId}`)
      .set('Authorization', `Bearer ${chefToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('marks messages as read', async () => {
    const res = await request(app)
      .patch(`/api/v1/chat/booking/${bookingId}/read`)
      .set('Authorization', `Bearer ${chefToken}`);

    expect(res.status).toBe(200);
  });
});
