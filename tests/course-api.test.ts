import request from 'supertest';
import { app } from '../src/server';
import sequelize from '../src/config/database';
import User, { UserRole } from '../src/models/User';
import Course, { CourseStatus } from '../src/models/Course';
import Category from '../src/models/Category';
import Lesson from '../src/models/Lesson';

describe('Course API Tests for Instructors', () => {
  let instructorToken: string;
  let adminToken: string;
  let studentToken: string;
  let instructorId: number;
  let adminId: number;
  let studentId: number;
  let categoryId: number;
  let courseId: number;
  let lessonId: number;

  beforeAll(async () => {
    // Connect to test database
    await sequelize.authenticate();
    
    // Create test users
    const instructor = await User.create({
      email: 'test.instructor@example.com',
      password: 'TestPass123',
      firstName: 'Test',
      lastName: 'Instructor',
      role: UserRole.INSTRUCTOR
    });
    instructorId = instructor.id;

    const admin = await User.create({
      email: 'test.admin@example.com',
      password: 'TestPass123',
      firstName: 'Test',
      lastName: 'Admin',
      role: UserRole.ADMIN
    });
    adminId = admin.id;

    const student = await User.create({
      email: 'test.student@example.com',
      password: 'TestPass123',
      firstName: 'Test',
      lastName: 'Student',
      role: UserRole.STUDENT
    });
    studentId = student.id;

    // Create test category
    const category = await Category.create({
      name: 'Test Category',
      description: 'Test category for testing'
    });
    categoryId = category.id;

    // Login to get tokens
    const instructorLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'test.instructor@example.com',
        password: 'TestPass123'
      });
    instructorToken = instructorLogin.body.data.token;

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'test.admin@example.com',
        password: 'TestPass123'
      });
    adminToken = adminLogin.body.data.token;

    const studentLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'test.student@example.com',
        password: 'TestPass123'
      });
    studentToken = studentLogin.body.data.token;
  });

  afterAll(async () => {
    // Clean up test data
    await User.destroy({ where: { id: [instructorId, adminId, studentId] } });
    await Category.destroy({ where: { id: categoryId } });
    await sequelize.close();
  });

  describe('POST /api/v1/courses - Create Course', () => {
    it('should create a course successfully as instructor', async () => {
      const courseData = {
        title: 'Test Course',
        description: 'A test course for testing',
        price: 49.99,
        categoryId: categoryId,
        level: 'beginner',
        language: 'English',
        duration: 120
      };

      const response = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send(courseData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(courseData.title);
      expect(response.body.data.instructorId).toBe(instructorId);
      expect(response.body.data.status).toBe('draft');

      courseId = response.body.data.id;
    });

    it('should fail to create course without authentication', async () => {
      const courseData = {
        title: 'Unauthorized Course',
        description: 'This should fail',
        price: 29.99,
        categoryId: categoryId
      };

      const response = await request(app)
        .post('/api/v1/courses')
        .send(courseData);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should fail to create course as student', async () => {
      const courseData = {
        title: 'Student Course',
        description: 'This should fail',
        price: 29.99,
        categoryId: categoryId
      };

      const response = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${studentToken}`)
        .send(courseData);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('should fail with invalid course data', async () => {
      const invalidCourseData = {
        title: '', // Empty title
        price: -10, // Negative price
        categoryId: 99999 // Non-existent category
      };

      const response = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send(invalidCourseData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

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
        .get('/api/v1/courses?search=Test Course');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.courses.length).toBeGreaterThan(0);
      expect(response.body.data.courses[0].title).toContain('Test Course');
    });

    it('should filter courses by category', async () => {
      const response = await request(app)
        .get(`/api/v1/courses?category=${categoryId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.courses.length).toBeGreaterThan(0);
    });

    it('should filter courses by instructor', async () => {
      const response = await request(app)
        .get(`/api/v1/courses?instructor=${instructorId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.courses.length).toBeGreaterThan(0);
    });

    it('should filter courses by status', async () => {
      const response = await request(app)
        .get('/api/v1/courses?status=draft');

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

  describe('GET /api/v1/courses/:id - Get Course by ID', () => {
    it('should get course by ID successfully', async () => {
      const response = await request(app)
        .get(`/api/v1/courses/${courseId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(courseId);
      expect(response.body.data.title).toBe('Test Course');
    });

    it('should get course with lessons when includeLessons=true', async () => {
      const response = await request(app)
        .get(`/api/v1/courses/${courseId}?includeLessons=true`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('lessons');
    });

    it('should return 404 for non-existent course', async () => {
      const response = await request(app)
        .get('/api/v1/courses/99999');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/v1/courses/:id - Update Course', () => {
    it('should update course successfully as instructor', async () => {
      const updateData = {
        title: 'Updated Test Course',
        description: 'Updated description',
        price: 59.99,
        status: 'published'
      };

      const response = await request(app)
        .put(`/api/v1/courses/${courseId}`)
        .set('Authorization', `Bearer ${instructorToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(updateData.title);
      expect(response.body.data.price).toBe(updateData.price);
      expect(response.body.data.status).toBe(updateData.status);
    });

    it('should fail to update course without authentication', async () => {
      const updateData = { title: 'Unauthorized Update' };

      const response = await request(app)
        .put(`/api/v1/courses/${courseId}`)
        .send(updateData);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should fail to update another instructor\'s course', async () => {
      // Create another instructor and course
      const otherInstructor = await User.create({
        email: 'other.instructor@example.com',
        password: 'TestPass123',
        firstName: 'Other',
        lastName: 'Instructor',
        role: UserRole.INSTRUCTOR
      });

      const otherCourse = await Course.create({
        title: 'Other Course',
        description: 'Other instructor course',
        price: 39.99,
        instructorId: otherInstructor.id,
        categoryId: categoryId
      });

      const otherInstructorLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'other.instructor@example.com',
          password: 'TestPass123'
        });

      const response = await request(app)
        .put(`/api/v1/courses/${otherCourse.id}`)
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({ title: 'Unauthorized Update' });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);

      // Clean up
      await otherCourse.destroy();
      await otherInstructor.destroy();
    });

    it('should allow admin to update any course', async () => {
      const updateData = {
        title: 'Admin Updated Course',
        price: 69.99
      };

      const response = await request(app)
        .put(`/api/v1/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(updateData.title);
    });
  });

  describe('DELETE /api/v1/courses/:id - Delete Course', () => {
    it('should fail to delete course as instructor (only admin can delete)', async () => {
      const response = await request(app)
        .delete(`/api/v1/courses/${courseId}`)
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('should delete course successfully as admin', async () => {
      const response = await request(app)
        .delete(`/api/v1/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should return 404 when trying to delete non-existent course', async () => {
      const response = await request(app)
        .delete('/api/v1/courses/99999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Lesson Management', () => {
    let testCourseId: number;

    beforeEach(async () => {
      // Create a test course for lesson tests
      const course = await Course.create({
        title: 'Lesson Test Course',
        description: 'Course for testing lessons',
        price: 29.99,
        instructorId: instructorId,
        categoryId: categoryId,
        status: CourseStatus.PUBLISHED
      });
      testCourseId = course.id;
    });

    afterEach(async () => {
      await Course.destroy({ where: { id: testCourseId } });
    });

    describe('POST /api/v1/courses/:id/lessons - Add Lesson', () => {
      it('should add lesson successfully as instructor', async () => {
        const lessonData = {
          title: 'Test Lesson',
          description: 'A test lesson',
          order: 1,
          type: 'video',
          duration: 30
        };

        const response = await request(app)
          .post(`/api/v1/courses/${testCourseId}/lessons`)
          .set('Authorization', `Bearer ${instructorToken}`)
          .send(lessonData);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.title).toBe(lessonData.title);
        expect(response.body.data.courseId).toBe(testCourseId);

        lessonId = response.body.data.id;
      });

      it('should fail to add lesson without authentication', async () => {
        const lessonData = { title: 'Unauthorized Lesson' };

        const response = await request(app)
          .post(`/api/v1/courses/${testCourseId}/lessons`)
          .send(lessonData);

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
      });

      it('should fail to add lesson to another instructor\'s course', async () => {
        const otherInstructor = await User.create({
          email: 'other.instructor2@example.com',
          password: 'TestPass123',
          firstName: 'Other',
          lastName: 'Instructor',
          role: UserRole.INSTRUCTOR
        });

        const otherCourse = await Course.create({
          title: 'Other Course',
          description: 'Other instructor course',
          price: 39.99,
          instructorId: otherInstructor.id,
          categoryId: categoryId
        });

        const lessonData = { title: 'Unauthorized Lesson' };

        const response = await request(app)
          .post(`/api/v1/courses/${otherCourse.id}/lessons`)
          .set('Authorization', `Bearer ${instructorToken}`)
          .send(lessonData);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);

        // Clean up
        await otherCourse.destroy();
        await otherInstructor.destroy();
      });
    });

    describe('GET /api/v1/courses/:id/lessons - Get Course Lessons', () => {
      it('should get course lessons successfully', async () => {
        // First add a lesson
        await Lesson.create({
          title: 'Test Lesson',
          description: 'A test lesson',
          order: 1,
          type: 'video',
          duration: 30,
          courseId: testCourseId
        });

        const response = await request(app)
          .get(`/api/v1/courses/${testCourseId}/lessons`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
      });

      it('should return empty array for course with no lessons', async () => {
        const emptyCourse = await Course.create({
          title: 'Empty Course',
          description: 'Course with no lessons',
          price: 19.99,
          instructorId: instructorId,
          categoryId: categoryId
        });

        const response = await request(app)
          .get(`/api/v1/courses/${emptyCourse.id}/lessons`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([]);

        await emptyCourse.destroy();
      });
    });

    describe('PUT /api/v1/courses/:courseId/lessons/:lessonId - Update Lesson', () => {
      let testLessonId: number;

      beforeEach(async () => {
        const lesson = await Lesson.create({
          title: 'Original Lesson',
          description: 'Original description',
          order: 1,
          type: 'video',
          duration: 30,
          courseId: testCourseId
        });
        testLessonId = lesson.id;
      });

      it('should update lesson successfully as instructor', async () => {
        const updateData = {
          title: 'Updated Lesson',
          description: 'Updated description',
          duration: 45
        };

        const response = await request(app)
          .put(`/api/v1/courses/${testCourseId}/lessons/${testLessonId}`)
          .set('Authorization', `Bearer ${instructorToken}`)
          .send(updateData);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.title).toBe(updateData.title);
        expect(response.body.data.duration).toBe(updateData.duration);
      });

      it('should fail to update lesson without authentication', async () => {
        const updateData = { title: 'Unauthorized Update' };

        const response = await request(app)
          .put(`/api/v1/courses/${testCourseId}/lessons/${testLessonId}`)
          .send(updateData);

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
      });
    });

    describe('DELETE /api/v1/courses/:courseId/lessons/:lessonId - Delete Lesson', () => {
      let testLessonId: number;

      beforeEach(async () => {
        const lesson = await Lesson.create({
          title: 'Lesson to Delete',
          description: 'This lesson will be deleted',
          order: 1,
          type: 'video',
          duration: 30,
          courseId: testCourseId
        });
        testLessonId = lesson.id;
      });

      it('should delete lesson successfully as instructor', async () => {
        const response = await request(app)
          .delete(`/api/v1/courses/${testCourseId}/lessons/${testLessonId}`)
          .set('Authorization', `Bearer ${instructorToken}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      it('should fail to delete lesson without authentication', async () => {
        const response = await request(app)
          .delete(`/api/v1/courses/${testCourseId}/lessons/${testLessonId}`);

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
      });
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

    it('should handle non-existent category filter', async () => {
      const response = await request(app)
        .get('/api/v1/courses?category=99999');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.courses).toEqual([]);
    });

    it('should handle non-existent instructor filter', async () => {
      const response = await request(app)
        .get('/api/v1/courses?instructor=99999');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.courses).toEqual([]);
    });

    it('should handle invalid status filter', async () => {
      const response = await request(app)
        .get('/api/v1/courses?status=invalid-status');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.courses).toEqual([]);
    });
  });
});
