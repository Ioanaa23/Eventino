import request from 'supertest';
import app from '../app';
import prisma from '../config/database';
import { Role } from '@prisma/client';
import bcrypt from 'bcrypt';

describe('Event Controller Integration Tests', () => {
  let adminToken: string;
  let userToken: string;
  let adminUserId: number;
  let testEventId: number;

  const adminEmail = `admin-events-${Date.now()}@test.com`;
  const userEmail = `user-events-${Date.now()}@test.com`;
  const testPassword = 'Test123!';

  beforeAll(async () => {
    // Create admin user
    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        password: await bcrypt.hash(testPassword, 10),
        roles: [Role.ADMIN, Role.USER],
      },
    });
    adminUserId = adminUser.id;

    // Create regular user
    await prisma.user.create({
      data: {
        email: userEmail,
        password: await bcrypt.hash(testPassword, 10),
        roles: [Role.USER],
      },
    });

    // Login as admin
    const adminLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: adminEmail, password: testPassword });
    adminToken = adminLoginRes.body.data.token;

    // Login as user
    const userLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: userEmail, password: testPassword });
    userToken = userLoginRes.body.data.token;
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.event.deleteMany({
      where: { title: { contains: 'Test Event' } },
    });
    await prisma.user.deleteMany({
      where: {
        email: { in: [adminEmail, userEmail] },
      },
    });
    await prisma.$disconnect();
  });

  // ===================================
  // Public Endpoints Tests
  // ===================================

  describe('GET /api/events', () => {
    it('should return empty array when no events exist', async () => {
      const res = await request(app).get('/api/events');

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.total).toBeGreaterThanOrEqual(0);
      expect(res.body.limit).toBe(20);
      expect(res.body.offset).toBe(0);
    });

    it('should support pagination parameters', async () => {
      const res = await request(app).get('/api/events?limit=5&offset=0');

      expect(res.statusCode).toEqual(200);
      expect(res.body.limit).toBe(5);
      expect(res.body.offset).toBe(0);
    });

    it('should support sorting parameters', async () => {
      const res = await request(app).get('/api/events?sortBy=title&sortOrder=desc');

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ===================================
  // Admin Endpoints Tests
  // ===================================

  describe('POST /api/events', () => {
    it('should create event with admin token', async () => {
      const eventData = {
        title: 'Test Event Concert',
        artist: 'Test Artist',
        category: 'Concert',
        date: '2025-12-31',
        location: 'Test Arena',
        startTime: '20:00',
        organizer: 'Test Organizer',
        description: 'A great test event for testing purposes',
        loyaltyPoints: 100,
        ticketTypes: [
          { name: 'VIP', price: 150, availableQuantity: 50 },
          { name: 'Standard', price: 75, availableQuantity: 200 },
        ],
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(eventData);

      expect(res.statusCode).toEqual(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('created');
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.title).toBe(eventData.title);
      expect(res.body.data.ticketTypes).toHaveLength(2);

      testEventId = res.body.data.id;
    });

    it('should reject event creation without admin token', async () => {
      const eventData = {
        title: 'Unauthorized Event',
        artist: 'Test Artist',
        category: 'Concert',
        date: '2025-12-31',
        location: 'Test Arena',
        startTime: '20:00',
        organizer: 'Test Organizer',
        description: 'Should not be created',
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(eventData);

      expect(res.statusCode).toEqual(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject event creation without authentication', async () => {
      const eventData = {
        title: 'Unauthenticated Event',
        artist: 'Test Artist',
        category: 'Concert',
        date: '2025-12-31',
        location: 'Test Arena',
        startTime: '20:00',
        organizer: 'Test Organizer',
        description: 'Should not be created',
      };

      const res = await request(app).post('/api/events').send(eventData);

      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
    });

    it('should validate required fields', async () => {
      const invalidEvent = {
        title: 'AB', // Too short
        artist: 'Test',
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidEvent);

      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/events/:id', () => {
    it('should get event by ID', async () => {
      const res = await request(app).get(`/api/events/${testEventId}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(testEventId);
      expect(res.body.data).toHaveProperty('title');
      expect(res.body.data).toHaveProperty('ticketTypes');
    });

    it('should return 404 for non-existent event', async () => {
      const res = await request(app).get('/api/events/999999');

      expect(res.statusCode).toEqual(404);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 for invalid ID', async () => {
      const res = await request(app).get('/api/events/invalid');

      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('should update event with admin token', async () => {
      const updateData = {
        title: 'Updated Test Event',
        loyaltyPoints: 200,
      };

      const res = await request(app)
        .put(`/api/events/${testEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe(updateData.title);
      expect(res.body.data.loyaltyPoints).toBe(updateData.loyaltyPoints);
    });

    it('should reject update without admin token', async () => {
      const updateData = { title: 'Unauthorized Update' };

      const res = await request(app)
        .put(`/api/events/${testEventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData);

      expect(res.statusCode).toEqual(403);
      expect(res.body.success).toBe(false);
    });

    it('should return 404 for non-existent event', async () => {
      const updateData = { title: 'Update Non-Existent' };

      const res = await request(app)
        .put('/api/events/999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);

      expect(res.statusCode).toEqual(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('should reject delete without admin token', async () => {
      const res = await request(app)
        .delete(`/api/events/${testEventId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toEqual(403);
      expect(res.body.success).toBe(false);
    });

    it('should delete event with admin token', async () => {
      const res = await request(app)
        .delete(`/api/events/${testEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('deleted');
    });

    it('should return 404 when deleting non-existent event', async () => {
      const res = await request(app)
        .delete('/api/events/999999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toEqual(404);
      expect(res.body.success).toBe(false);
    });
  });

  // ===================================
  // Additional Endpoints Tests
  // ===================================

  describe('GET /api/events/search', () => {
    it('should search events by query', async () => {
      const res = await request(app).get('/api/events/search?q=test');

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeInstanceOf(Array);
    });

    it('should require search query parameter', async () => {
      const res = await request(app).get('/api/events/search');

      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/events/upcoming', () => {
    it('should get upcoming events', async () => {
      const res = await request(app).get('/api/events/upcoming');

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeInstanceOf(Array);
    });
  });

  describe('GET /api/events/category/:category', () => {
    it('should get events by category', async () => {
      const res = await request(app).get('/api/events/category/Concert');

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeInstanceOf(Array);
    });
  });
});







