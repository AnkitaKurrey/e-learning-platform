import request from 'supertest';
import { app } from '../src/server';

describe('Course API Simple Tests', () => {
  describe('GET /api/v1/courses - Get Courses', () => {
    it('should get all courses with pagination', async () => {
      const response = await request(app)
        .get('/api/v1/courses?page=1&limit=10');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('courses');
      expect(response.body.data).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data.courses)).toBe(true);
    });

    it('should filter courses by search term', async () => {
      const response = await request(app)
        .get('/api/v1/courses?search=Web Development');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.courses)).toBe(true);
    });

    it('should filter courses by status', async () => {
      const response = await request(app)
        .get('/api/v1/courses?status=published');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should filter courses by level', async () => {
      const response = await request(app)
        .get('/api/v1/courses?level=beginner');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/v1/categories - Get Categories', () => {
    it('should get all categories successfully', async () => {
      const response = await request(app)
        .get('/api/v1/categories');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('Authentication Tests', () => {
    it('should require authentication for protected routes', async () => {
      const response = await request(app)
        .post('/api/v1/courses')
        .send({
          title: 'Test Course',
          description: 'Test description',
          price: 49.99
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should require authentication for course updates', async () => {
      const response = await request(app)
        .put('/api/v1/courses/1')
        .send({
          title: 'Updated Course'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle invalid course ID format', async () => {
      const response = await request(app)
        .get('/api/v1/courses/invalid-id');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should handle invalid pagination parameters', async () => {
      const response = await request(app)
        .get('/api/v1/courses?page=invalid&limit=invalid');

      expect(response.status).toBe(200); // Should still work with defaults
      expect(response.body.success).toBe(true);
    });

    it('should handle non-existent course', async () => {
      const response = await request(app)
        .get('/api/v1/courses/99999');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('E-Learning Platform API is running');
    });
  });
});
