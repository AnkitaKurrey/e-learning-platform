# Progress API Testing Guide

This guide provides comprehensive testing instructions for the Progress-related APIs in the E-Learning Platform.

## Overview

The Progress API consists of three main endpoints:

1. **POST** `/api/v1/progress/:courseId/lessons/:lessonId` - Update lesson progress
2. **GET** `/api/v1/progress/:courseId` - Get course progress for current user
3. **GET** `/api/v1/progress/courses/:courseId/students` - Get all students' progress for a course (Instructor only)

## Prerequisites

Before testing, ensure you have:

1. **Server Running**: Start the development server
   ```bash
   npm run dev
   ```

2. **Database Setup**: Ensure the database is running and seeded with test data
   ```bash
   npm run db:reset
   npm run seed
   ```

3. **Test Data**: Create test users, courses, and enrollments

## Test Data Setup

### 1. Create Test Users

First, create test users using the authentication API:

```bash
# Create a student
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@test.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "Student",
    "role": "student"
  }'

# Create an instructor
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "instructor@test.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "Instructor",
    "role": "instructor"
  }'
```

### 2. Login to Get JWT Tokens

```bash
# Login as student
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@test.com",
    "password": "password123"
  }'

# Login as instructor
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "instructor@test.com",
    "password": "password123"
  }'
```

Save the JWT tokens from the responses for use in subsequent tests.

### 3. Create Test Course and Lessons

```bash
# Create a course (as instructor)
curl -X POST http://localhost:3000/api/v1/courses \
  -H "Authorization: Bearer YOUR_INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Course for Progress",
    "description": "A test course for progress tracking",
    "price": 49.99,
    "level": "beginner",
    "categoryId": 1
  }'

# Add lessons to the course
curl -X POST http://localhost:3000/api/v1/courses/1/lessons \
  -H "Authorization: Bearer YOUR_INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Lesson 1",
    "content": "Test lesson content",
    "order": 1,
    "type": "video",
    "duration": 300
  }'
```

### 4. Enroll Student in Course

```bash
# Enroll student in course
curl -X POST http://localhost:3000/api/v1/enrollments \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "courseId": 1
  }'
```

## API Testing

### 1. Update Lesson Progress

**Endpoint**: `POST /api/v1/progress/:courseId/lessons/:lessonId`

#### Test Cases:

##### ✅ Valid Progress Update
```bash
curl -X POST http://localhost:3000/api/v1/progress/1/lessons/1 \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "isCompleted": true,
    "timeSpent": 300,
    "score": 85.5
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "studentId": 1,
    "courseId": 1,
    "lessonId": 1,
    "isCompleted": true,
    "timeSpent": 300,
    "score": 85.5,
    "completedAt": "2024-01-01T12:00:00.000Z",
    "createdAt": "2024-01-01T12:00:00.000Z",
    "updatedAt": "2024-01-01T12:00:00.000Z"
  }
}
```

##### ❌ Missing Authentication
```bash
curl -X POST http://localhost:3000/api/v1/progress/1/lessons/1 \
  -H "Content-Type: application/json" \
  -d '{
    "isCompleted": true
  }'
```

**Expected Response**: `401 Unauthorized`

##### ❌ Missing Required Field
```bash
curl -X POST http://localhost:3000/api/v1/progress/1/lessons/1 \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "timeSpent": 300
  }'
```

**Expected Response**: `400 Bad Request`

##### ❌ Invalid Score Range
```bash
curl -X POST http://localhost:3000/api/v1/progress/1/lessons/1 \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "isCompleted": true,
    "score": 150
  }'
```

**Expected Response**: `400 Bad Request`

##### ❌ Invalid TimeSpent
```bash
curl -X POST http://localhost:3000/api/v1/progress/1/lessons/1 \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "isCompleted": true,
    "timeSpent": -10
  }'
```

**Expected Response**: `400 Bad Request`

##### ❌ Not Enrolled in Course
```bash
# Use a student token for a course they're not enrolled in
curl -X POST http://localhost:3000/api/v1/progress/999/lessons/1 \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "isCompleted": true
  }'
```

**Expected Response**: `403 Forbidden`

### 2. Get Course Progress

**Endpoint**: `GET /api/v1/progress/:courseId`

#### Test Cases:

##### ✅ Valid Course Progress Request
```bash
curl -X GET http://localhost:3000/api/v1/progress/1 \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN"
```

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "courseId": 1,
    "courseTitle": "Test Course for Progress",
    "totalLessons": 3,
    "completedLessons": 2,
    "completionPercentage": 66.67,
    "lessonProgress": [
      {
        "lessonId": 1,
        "title": "Test Lesson 1",
        "order": 1,
        "type": "video",
        "duration": 300,
        "isCompleted": true,
        "timeSpent": 300,
        "score": 85.5,
        "completedAt": "2024-01-01T12:00:00.000Z"
      }
    ]
  }
}
```

##### ❌ Missing Authentication
```bash
curl -X GET http://localhost:3000/api/v1/progress/1
```

**Expected Response**: `401 Unauthorized`

##### ❌ Not Enrolled in Course
```bash
curl -X GET http://localhost:3000/api/v1/progress/999 \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN"
```

**Expected Response**: `403 Forbidden`

##### ❌ Invalid Course ID
```bash
curl -X GET http://localhost:3000/api/v1/progress/invalid-id \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN"
```

**Expected Response**: `400 Bad Request`

### 3. Get Student Progress for Instructor

**Endpoint**: `GET /api/v1/progress/courses/:courseId/students`

#### Test Cases:

##### ✅ Valid Instructor Request
```bash
curl -X GET http://localhost:3000/api/v1/progress/courses/1/students \
  -H "Authorization: Bearer YOUR_INSTRUCTOR_TOKEN"
```

**Expected Response**:
```json
{
  "success": true,
  "data": [
    {
      "studentId": 1,
      "enrolledAt": "2024-01-01T10:00:00.000Z",
      "status": "active",
      "completedLessons": 2,
      "totalLessons": 3,
      "completionPercentage": 66.67,
      "lastActivity": 1704110400000
    }
  ]
}
```

##### ❌ Missing Authentication
```bash
curl -X GET http://localhost:3000/api/v1/progress/courses/1/students
```

**Expected Response**: `401 Unauthorized`

##### ❌ Student Access (Insufficient Permissions)
```bash
curl -X GET http://localhost:3000/api/v1/progress/courses/1/students \
  -H "Authorization: Bearer YOUR_STUDENT_TOKEN"
```

**Expected Response**: `403 Forbidden`

##### ❌ Instructor Accessing Another Instructor's Course
```bash
# Use instructor token for a course they don't own
curl -X GET http://localhost:3000/api/v1/progress/courses/999/students \
  -H "Authorization: Bearer YOUR_INSTRUCTOR_TOKEN"
```

**Expected Response**: `404 Not Found`

## Automated Testing

### Using Jest (Unit Tests)

Run the comprehensive test suite:

```bash
npm test -- tests/progress-api.test.ts --verbose
```

### Using Manual Test Script

Run the Node.js test script:

```bash
node tests/test-progress-manual.js
```

### Using Curl Test Script

Run the bash test script:

```bash
./tests/progress-api-curl-test.sh
```

## Test Scenarios

### Scenario 1: Complete Course Progress Tracking

1. **Setup**: Create course with 3 lessons, enroll student
2. **Test**: Update progress for each lesson
3. **Verify**: Course completion percentage increases correctly
4. **Test**: Get course progress shows accurate data

### Scenario 2: Instructor Monitoring

1. **Setup**: Multiple students enrolled in course
2. **Test**: Instructor can view all students' progress
3. **Verify**: Progress data includes completion percentages and last activity

### Scenario 3: Progress Updates

1. **Setup**: Student has existing progress
2. **Test**: Update progress multiple times for same lesson
3. **Verify**: Latest progress data is saved correctly

### Scenario 4: Error Handling

1. **Test**: Invalid course/lesson IDs
2. **Test**: Unauthorized access attempts
3. **Test**: Invalid data validation
4. **Verify**: Appropriate error responses

## Validation Rules

### Progress Update Validation

- `isCompleted`: Required boolean
- `timeSpent`: Optional integer, minimum 0
- `score`: Optional float, range 0-100

### Authorization Rules

- **Update Progress**: Must be enrolled student
- **Get Course Progress**: Must be enrolled student
- **Get Student Progress**: Must be course instructor

### Business Rules

- Progress can only be tracked for enrolled students
- Lessons must belong to the specified course
- Completion percentage is calculated as (completed/total) * 100
- `completedAt` is automatically set when `isCompleted` is true

## Common Issues and Solutions

### Issue: 401 Unauthorized
**Solution**: Ensure valid JWT token is provided in Authorization header

### Issue: 403 Forbidden
**Solution**: Check user permissions and enrollment status

### Issue: 404 Not Found
**Solution**: Verify course/lesson IDs exist and belong to the correct user

### Issue: 400 Bad Request
**Solution**: Check request body validation and parameter formats

## Performance Testing

For performance testing, consider:

1. **Load Testing**: Multiple concurrent progress updates
2. **Data Volume**: Large number of lessons and students
3. **Response Time**: Progress calculation with many lessons
4. **Database Performance**: Index usage on progress queries

## Security Testing

1. **Authentication**: Verify JWT token validation
2. **Authorization**: Test role-based access control
3. **Data Isolation**: Ensure students can't access other students' progress
4. **Input Validation**: Test for SQL injection and XSS prevention
