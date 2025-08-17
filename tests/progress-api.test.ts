import request from 'supertest';
import { app } from '../src/server';
import sequelize from '../src/config/database';
import User from '../src/models/User';
import Course from '../src/models/Course';
import Lesson from '../src/models/Lesson';
import Enrollment from '../src/models/Enrollment';
import Progress from '../src/models/Progress';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-testing-only';
process.env.DB_NAME = 'e_learning_test_db';

describe('Progress API Tests', () => {
  let studentToken: string;
  let instructorToken: string;
  let studentId: number;
  let instructorId: number;
  let courseId: number;
  let lessonId: number;
  let enrollmentId: number;

  beforeAll(async () => {
    // Test database connection
    try {
      await sequelize.authenticate();
      console.log('✅ Test database connected successfully');
    } catch (error) {
      console.error('❌ Test database connection failed:', error);
      throw new Error('Database connection required for tests');
    }

    // Create test users
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const student = await User.create({
      email: 'student@test.com',
      password: hashedPassword,
      firstName: 'Test',
      lastName: 'Student',
      role: 'student'
    });
    studentId = student.id;

    const instructor = await User.create({
      email: 'instructor@test.com',
      password: hashedPassword,
      firstName: 'Test',
      lastName: 'Instructor',
      role: 'instructor'
    });
    instructorId = instructor.id;

    // Create test course
    const course = await Course.create({
      title: 'Test Course for Progress',
      description: 'A test course for progress tracking',
      price: 49.99,
      instructorId: instructorId,
      status: 'published',
      level: 'beginner',
      categoryId: 1
    });
    courseId = course.id;

    // Create test lesson
    const lesson = await Lesson.create({
      title: 'Test Lesson',
      content: 'Test lesson content',
      order: 1,
      courseId: courseId,
      type: 'video',
      duration: 300
    });
    lessonId = lesson.id;

    // Create enrollment
    const enrollment = await Enrollment.create({
      studentId: studentId,
      courseId: courseId,
      status: 'active'
    });
    enrollmentId = enrollment.id;

    // Generate tokens
    studentToken = jwt.sign(
      { userId: studentId, email: 'student@test.com', role: 'student' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    instructorToken = jwt.sign(
      { userId: instructorId, email: 'instructor@test.com', role: 'instructor' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    try {
      // Clean up test data
      if (courseId) {
        await Progress.destroy({ where: { courseId } });
      }
      if (enrollmentId) {
        await Enrollment.destroy({ where: { id: enrollmentId } });
      }
      if (lessonId) {
        await Lesson.destroy({ where: { id: lessonId } });
      }
      if (courseId) {
        await Course.destroy({ where: { id: courseId } });
      }
      if (studentId && instructorId) {
        await User.destroy({ where: { id: [studentId, instructorId] } });
      }
      await sequelize.close();
    } catch (error) {
      console.error('Error during test cleanup:', error);
    }
  });

  describe('POST /api/v1/progress/:courseId/lessons/:lessonId - Update Progress', () => {
    it('should update lesson progress successfully', async () => {
      const progressData = {
        isCompleted: true,
        timeSpent: 300,
        score: 85.5
      };

      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send(progressData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.isCompleted).toBe(true);
      expect(response.body.data.timeSpent).toBe(300);
      expect(response.body.data.score).toBe(85.5);
      expect(response.body.data.completedAt).toBeTruthy();
    });

    it('should update progress without optional fields', async () => {
      const progressData = {
        isCompleted: false
      };

      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send(progressData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.isCompleted).toBe(false);
      expect(response.body.data.completedAt).toBeNull();
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .send({ isCompleted: true });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should require enrollment in the course', async () => {
      // Create another student without enrollment
      const anotherStudent = await User.create({
        email: 'another@test.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Another',
        lastName: 'Student',
        role: 'student'
      });

      const anotherToken = jwt.sign(
        { userId: anotherStudent.id, email: 'another@test.com', role: 'student' },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${anotherToken}`)
        .send({ isCompleted: true });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);

      // Clean up
      await User.destroy({ where: { id: anotherStudent.id } });
    });

    it('should validate lesson exists in course', async () => {
      // Create a lesson in a different course
      const otherCourse = await Course.create({
        title: 'Other Course',
        description: 'Another test course',
        price: 29.99,
        instructorId: instructorId,
        status: 'published',
        level: 'beginner',
        categoryId: 1
      });

      const otherLesson = await Lesson.create({
        title: 'Other Lesson',
        content: 'Other lesson content',
        order: 1,
        courseId: otherCourse.id,
        type: 'video',
        duration: 200
      });

      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${otherLesson.id}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: true });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);

      // Clean up
      await Lesson.destroy({ where: { id: otherLesson.id } });
      await Course.destroy({ where: { id: otherCourse.id } });
    });

    it('should validate request body', async () => {
      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should validate score range', async () => {
      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: true, score: 150 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should validate timeSpent is non-negative', async () => {
      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: true, timeSpent: -10 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/progress/:courseId - Get Course Progress', () => {
    it('should get course progress successfully', async () => {
      const response = await request(app)
        .get(`/api/v1/progress/${courseId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('courseId');
      expect(response.body.data).toHaveProperty('courseTitle');
      expect(response.body.data).toHaveProperty('totalLessons');
      expect(response.body.data).toHaveProperty('completedLessons');
      expect(response.body.data).toHaveProperty('completionPercentage');
      expect(response.body.data).toHaveProperty('lessonProgress');
      expect(Array.isArray(response.body.data.lessonProgress)).toBe(true);
      expect(response.body.data.totalLessons).toBe(1);
      expect(response.body.data.completedLessons).toBe(1);
      expect(response.body.data.completionPercentage).toBe(100);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get(`/api/v1/progress/${courseId}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should require enrollment in the course', async () => {
      // Create another student without enrollment
      const anotherStudent = await User.create({
        email: 'another2@test.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Another',
        lastName: 'Student',
        role: 'student'
      });

      const anotherToken = jwt.sign(
        { userId: anotherStudent.id, email: 'another2@test.com', role: 'student' },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get(`/api/v1/progress/${courseId}`)
        .set('Authorization', `Bearer ${anotherToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);

      // Clean up
      await User.destroy({ where: { id: anotherStudent.id } });
    });

    it('should handle non-existent course', async () => {
      const response = await request(app)
        .get('/api/v1/progress/99999')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should handle invalid course ID format', async () => {
      const response = await request(app)
        .get('/api/v1/progress/invalid-id')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/progress/courses/:courseId/students - Get Student Progress for Instructor', () => {
    it('should get student progress for instructor successfully', async () => {
      const response = await request(app)
        .get(`/api/v1/progress/courses/${courseId}/students`)
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(1);
      
      const studentProgress = response.body.data[0];
      expect(studentProgress).toHaveProperty('studentId');
      expect(studentProgress).toHaveProperty('enrolledAt');
      expect(studentProgress).toHaveProperty('status');
      expect(studentProgress).toHaveProperty('completedLessons');
      expect(studentProgress).toHaveProperty('totalLessons');
      expect(studentProgress).toHaveProperty('completionPercentage');
      expect(studentProgress).toHaveProperty('lastActivity');
      expect(studentProgress.studentId).toBe(studentId);
      expect(studentProgress.completedLessons).toBe(1);
      expect(studentProgress.totalLessons).toBe(1);
      expect(studentProgress.completionPercentage).toBe(100);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get(`/api/v1/progress/courses/${courseId}/students`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should require instructor role', async () => {
      const response = await request(app)
        .get(`/api/v1/progress/courses/${courseId}/students`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('should only allow instructor to access their own course', async () => {
      // Create another instructor
      const anotherInstructor = await User.create({
        email: 'another-instructor@test.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Another',
        lastName: 'Instructor',
        role: 'instructor'
      });

      const anotherInstructorToken = jwt.sign(
        { userId: anotherInstructor.id, email: 'another-instructor@test.com', role: 'instructor' },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get(`/api/v1/progress/courses/${courseId}/students`)
        .set('Authorization', `Bearer ${anotherInstructorToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);

      // Clean up
      await User.destroy({ where: { id: anotherInstructor.id } });
    });

    it('should handle non-existent course', async () => {
      const response = await request(app)
        .get('/api/v1/progress/courses/99999/students')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should handle invalid course ID format', async () => {
      const response = await request(app)
        .get('/api/v1/progress/courses/invalid-id/students')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Progress Tracking Scenarios', () => {
    it('should track multiple lessons progress', async () => {
      // Create additional lessons
      const lesson2 = await Lesson.create({
        title: 'Test Lesson 2',
        content: 'Test lesson 2 content',
        order: 2,
        courseId: courseId,
        type: 'quiz',
        duration: 600
      });

      const lesson3 = await Lesson.create({
        title: 'Test Lesson 3',
        content: 'Test lesson 3 content',
        order: 3,
        courseId: courseId,
        type: 'assignment',
        duration: 900
      });

      // Update progress for lesson 2
      await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lesson2.id}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: true, timeSpent: 450, score: 92.5 });

      // Update progress for lesson 3 (not completed)
      await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lesson3.id}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: false, timeSpent: 300 });

      // Get course progress
      const response = await request(app)
        .get(`/api/v1/progress/${courseId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.totalLessons).toBe(3);
      expect(response.body.data.completedLessons).toBe(2);
      expect(response.body.data.completionPercentage).toBe(66.67);

      const lessonProgress = response.body.data.lessonProgress;
      expect(lessonProgress.length).toBe(3);
      
      const completedLessons = lessonProgress.filter((l: any) => l.isCompleted);
      expect(completedLessons.length).toBe(2);

      // Clean up
      await Lesson.destroy({ where: { id: [lesson2.id, lesson3.id] } });
    });

    it('should handle progress updates for the same lesson', async () => {
      // First update
      await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: false, timeSpent: 100 });

      // Second update
      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: true, timeSpent: 300, score: 95.0 });

      expect(response.status).toBe(200);
      expect(response.body.data.isCompleted).toBe(true);
      expect(response.body.data.timeSpent).toBe(300);
      expect(response.body.data.score).toBe(95.0);
    });
  });
});
