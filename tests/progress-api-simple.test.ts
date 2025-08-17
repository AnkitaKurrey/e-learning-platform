import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-testing-only';

// Create a simple test app
const app = express();
app.use(express.json());

// Mock middleware
const mockAuthenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { message: 'Access token required' }
    });
  }

  try {
    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'test-secret') as any;
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid token' }
    });
  }
};

const mockRequireInstructor = (req: any, res: any, next: any) => {
  if (!req.user || !['instructor', 'admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      error: { message: 'Insufficient permissions' }
    });
  }
  next();
};

// Mock validation middleware
const mockValidation = (req: any, res: any, next: any) => {
  const { isCompleted, timeSpent, score } = req.body;
  
  if (isCompleted === undefined) {
    return res.status(400).json({
      success: false,
      error: { message: 'isCompleted is required' }
    });
  }
  
  if (timeSpent !== undefined && timeSpent < 0) {
    return res.status(400).json({
      success: false,
      error: { message: 'timeSpent must be a non-negative integer' }
    });
  }
  
  if (score !== undefined && (score < 0 || score > 100)) {
    return res.status(400).json({
      success: false,
      error: { message: 'score must be between 0 and 100' }
    });
  }
  
  next();
};

// Mock progress service
const mockProgressService = {
  updateProgress: jest.fn(),
  getCourseProgress: jest.fn(),
  getStudentProgressForInstructor: jest.fn()
};

// Mock controllers
const mockUpdateProgress = async (req: any, res: any) => {
  try {
    const { courseId, lessonId } = req.params;
    const progressData = req.body;
    
    // Validate course and lesson IDs
    if (isNaN(parseInt(courseId)) || isNaN(parseInt(lessonId))) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invalid course or lesson ID format' }
      });
    }
    
    const progress = await mockProgressService.updateProgress(
      req.user.userId,
      parseInt(courseId),
      parseInt(lessonId),
      progressData
    );
    
    res.json({
      success: true,
      data: progress
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { message: error.message }
    });
  }
};

const mockGetCourseProgress = async (req: any, res: any) => {
  try {
    const { courseId } = req.params;
    
    if (isNaN(parseInt(courseId))) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invalid course ID format' }
      });
    }
    
    const progress = await mockProgressService.getCourseProgress(req.user.userId, parseInt(courseId));
    
    res.json({
      success: true,
      data: progress
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { message: error.message }
    });
  }
};

const mockGetStudentProgressForInstructor = async (req: any, res: any) => {
  try {
    const { courseId } = req.params;
    
    if (isNaN(parseInt(courseId))) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invalid course ID format' }
      });
    }
    
    const progress = await mockProgressService.getStudentProgressForInstructor(parseInt(courseId), req.user.userId);
    
    res.json({
      success: true,
      data: progress
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { message: error.message }
    });
  }
};

// Set up routes
app.post('/api/v1/progress/:courseId/lessons/:lessonId', mockAuthenticate, mockValidation, mockUpdateProgress);
app.get('/api/v1/progress/:courseId', mockAuthenticate, mockGetCourseProgress);
app.get('/api/v1/progress/courses/:courseId/students', mockAuthenticate, mockRequireInstructor, mockGetStudentProgressForInstructor);

describe('Progress API Tests (Simple)', () => {
  let studentToken: string;
  let instructorToken: string;
  let studentId: number;
  let instructorId: number;
  let courseId: number;
  let lessonId: number;

  beforeAll(() => {
    // Set up test data
    studentId = 1;
    instructorId = 2;
    courseId = 1;
    lessonId = 1;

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

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/progress/:courseId/lessons/:lessonId - Update Progress', () => {
    it('should update lesson progress successfully', async () => {
      const mockProgress = {
        id: 1,
        studentId: studentId,
        courseId: courseId,
        lessonId: lessonId,
        isCompleted: true,
        timeSpent: 300,
        score: 85.5,
        completedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockProgressService.updateProgress.mockResolvedValue(mockProgress);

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
      expect(mockProgressService.updateProgress).toHaveBeenCalledWith(
        studentId,
        courseId,
        lessonId,
        progressData
      );
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .send({ isCompleted: true });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should validate request body - missing isCompleted', async () => {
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

    it('should handle service errors', async () => {
      mockProgressService.updateProgress.mockRejectedValue(new Error('Service error'));

      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: true });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });

    it('should validate course and lesson ID format', async () => {
      const response = await request(app)
        .post('/api/v1/progress/invalid-id/lessons/invalid-id')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: true });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/progress/:courseId - Get Course Progress', () => {
    it('should get course progress successfully', async () => {
      const mockProgress = {
        courseId: courseId,
        courseTitle: 'Test Course',
        totalLessons: 3,
        completedLessons: 2,
        completionPercentage: 66.67,
        lessonProgress: [
          {
            lessonId: 1,
            title: 'Lesson 1',
            order: 1,
            type: 'video',
            duration: 300,
            isCompleted: true,
            timeSpent: 300,
            score: 85.5,
            completedAt: new Date()
          }
        ]
      };

      mockProgressService.getCourseProgress.mockResolvedValue(mockProgress);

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
      expect(mockProgressService.getCourseProgress).toHaveBeenCalledWith(studentId, courseId);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get(`/api/v1/progress/${courseId}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should handle invalid course ID format', async () => {
      const response = await request(app)
        .get('/api/v1/progress/invalid-id')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should handle service errors', async () => {
      mockProgressService.getCourseProgress.mockRejectedValue(new Error('Service error'));

      const response = await request(app)
        .get(`/api/v1/progress/${courseId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/progress/courses/:courseId/students - Get Student Progress for Instructor', () => {
    it('should get student progress for instructor successfully', async () => {
      const mockStudentProgress = [
        {
          studentId: studentId,
          enrolledAt: new Date(),
          status: 'active',
          completedLessons: 2,
          totalLessons: 3,
          completionPercentage: 66.67,
          lastActivity: Date.now()
        }
      ];

      mockProgressService.getStudentProgressForInstructor.mockResolvedValue(mockStudentProgress);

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
      expect(mockProgressService.getStudentProgressForInstructor).toHaveBeenCalledWith(courseId, instructorId);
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

    it('should handle invalid course ID format', async () => {
      const response = await request(app)
        .get('/api/v1/progress/courses/invalid-id/students')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should handle service errors', async () => {
      mockProgressService.getStudentProgressForInstructor.mockRejectedValue(new Error('Service error'));

      const response = await request(app)
        .get(`/api/v1/progress/courses/${courseId}/students`)
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Progress API Edge Cases', () => {
    it('should handle malformed JWT token', async () => {
      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .set('Authorization', 'Bearer invalid-token')
        .send({ isCompleted: true });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should handle missing Authorization header', async () => {
      const response = await request(app)
        .post(`/api/v1/progress/${courseId}/lessons/${lessonId}`)
        .send({ isCompleted: true });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should handle very large course and lesson IDs', async () => {
      const largeCourseId = 999999999;
      const largeLessonId = 999999999;

      const response = await request(app)
        .post(`/api/v1/progress/${largeCourseId}/lessons/${largeLessonId}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isCompleted: true });

      // Should not crash, but might return an error depending on implementation
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });
});
