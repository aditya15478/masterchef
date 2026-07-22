import request from 'supertest';
import { Role, BookingStatus, PaymentStatus, PaymentMethod } from '@prisma/client';
import { createApp } from '../app';
import { prisma } from '@config/database';
import { createTestUser, deleteTestUser } from './testUtils';

const app = createApp();

describe('Payment access control (GET /api/v1/payments/:id)', () => {
  let customer: Awaited<ReturnType<typeof createTestUser>>;
  let ownerChef: Awaited<ReturnType<typeof createTestUser>>;
  let strangerChef: Awaited<ReturnType<typeof createTestUser>>;
  let requestId: string;
  let bookingId: string;
  let paymentId: string;

  beforeAll(async () => {
    const suffix = Date.now();
    customer = await createTestUser({
      name: 'Test Customer',
      email: `test-customer-${suffix}@example.com`,
      role: Role.USER,
    });
    ownerChef = await createTestUser({
      name: 'Test Owner Chef',
      email: `test-owner-chef-${suffix}@example.com`,
      role: Role.CHEF,
    });
    strangerChef = await createTestUser({
      name: 'Test Stranger Chef',
      email: `test-stranger-chef-${suffix}@example.com`,
      role: Role.CHEF,
    });

    const req = await prisma.request.create({
      data: {
        userId: customer.user.id,
        dishName: 'Test Dish',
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
        chefId: ownerChef.user.id,
        agreedPrice: 500,
        bookingStatus: BookingStatus.ACCEPTED,
      },
    });
    bookingId = booking.id;

    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount: 500,
        platformFee: 75,
        chefAmount: 425,
        paymentMethod: PaymentMethod.RAZORPAY,
        paymentStatus: PaymentStatus.COMPLETED,
      },
    });
    paymentId = payment.id;
  });

  afterAll(async () => {
    await prisma.payment.delete({ where: { id: paymentId } }).catch(() => undefined);
    await prisma.booking.delete({ where: { id: bookingId } }).catch(() => undefined);
    await prisma.request.delete({ where: { id: requestId } }).catch(() => undefined);
    await deleteTestUser(customer.user.id);
    await deleteTestUser(ownerChef.user.id);
    await deleteTestUser(strangerChef.user.id);
  });

  async function loginAs(email: string, password: string): Promise<string> {
    const res = await request(app).post('/api/v1/auth/login').send({ email, password });
    return res.body.data.accessToken as string;
  }

  it('allows the customer who owns the booking to view the payment', async () => {
    const token = await loginAs(customer.user.email, customer.password);
    const res = await request(app)
      .get(`/api/v1/payments/${paymentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(paymentId);
  });

  it('allows the chef who owns the booking to view the payment', async () => {
    const token = await loginAs(ownerChef.user.email, ownerChef.password);
    const res = await request(app)
      .get(`/api/v1/payments/${paymentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('rejects a chef who is not part of the booking with 403', async () => {
    const token = await loginAs(strangerChef.user.email, strangerChef.password);
    const res = await request(app)
      .get(`/api/v1/payments/${paymentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('rejects an unauthenticated request with 401', async () => {
    const res = await request(app).get(`/api/v1/payments/${paymentId}`);
    expect(res.status).toBe(401);
  });
});
