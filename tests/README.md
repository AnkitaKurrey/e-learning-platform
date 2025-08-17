# Course API Tests for Instructors

This test suite comprehensively tests all course-related APIs for instructors, covering authentication, authorization, validation, and edge cases.

## 🎯 Test Coverage

### 1. Course Creation (`POST /api/v1/courses`)
- ✅ **Success Case**: Instructor creates course successfully
- ✅ **Authentication**: Fails without JWT token
- ✅ **Authorization**: Students cannot create courses
- ✅ **Validation**: Invalid data (empty title, negative price, non-existent category)

### 2. Course Retrieval (`GET /api/v1/courses`)
- ✅ **Pagination**: Page and limit parameters
- ✅ **Search**: Title and description search
- ✅ **Filtering**: By category, instructor, status, level
- ✅ **Response Format**: Proper JSON structure with pagination

### 3. Course Details (`GET /api/v1/courses/:id`)
- ✅ **Success Case**: Get course by ID
- ✅ **With Lessons**: Include lessons when requested
- ✅ **Not Found**: 404 for non-existent course

### 4. Course Updates (`PUT /api/v1/courses/:id`)
- ✅ **Success Case**: Instructor updates own course
- ✅ **Authentication**: Fails without token
- ✅ **Authorization**: Cannot update another instructor's course
- ✅ **Admin Rights**: Admin can update any course

### 5. Course Deletion (`DELETE /api/v1/courses/:id`)
- ✅ **Authorization**: Only admins can delete courses
- ✅ **Success Case**: Admin deletes course
- ✅ **Not Found**: 404 for non-existent course

### 6. Lesson Management
#### Add Lesson (`POST /api/v1/courses/:id/lessons`)
- ✅ **Success Case**: Instructor adds lesson to own course
- ✅ **Authentication**: Fails without token
- ✅ **Authorization**: Cannot add to another instructor's course

#### Get Lessons (`GET /api/v1/courses/:id/lessons`)
- ✅ **Success Case**: Get course lessons
- ✅ **Empty Course**: Returns empty array for course with no lessons

#### Update Lesson (`PUT /api/v1/courses/:courseId/lessons/:lessonId`)
- ✅ **Success Case**: Instructor updates lesson
- ✅ **Authentication**: Fails without token

#### Delete Lesson (`DELETE /api/v1/courses/:courseId/lessons/:lessonId`)
- ✅ **Success Case**: Instructor deletes lesson
- ✅ **Authentication**: Fails without token

### 7. Categories (`GET /api/v1/categories`)
- ✅ **Success Case**: Get all categories

### 8. Edge Cases & Error Handling
- ✅ **Invalid ID**: Non-numeric course IDs
- ✅ **Invalid Pagination**: Non-numeric page/limit
- ✅ **Non-existent Filters**: Invalid category, instructor, status
- ✅ **SQL Injection Prevention**: Proper parameter handling

## 🚀 Running Tests

### Prerequisites
1. **Server Running**: Make sure your API server is running (`npm run dev`)
2. **Database**: Ensure SQL Server is connected and accessible
3. **Dependencies**: Install test dependencies if needed

### Test Commands

```bash
# Run all course API tests
npm run test:courses

# Run all API tests
npm run test:api

# Run with watch mode
npm run test:watch

# Run specific test file
npx jest tests/course-api.test.ts --verbose
```

### Manual Test Runner
```bash
# Run the test runner script
node tests/run-tests.js
```

## 📊 Test Scenarios

### Authentication Tests
- [x] Missing JWT token
- [x] Invalid JWT token
- [x] Expired JWT token
- [x] Valid JWT token

### Authorization Tests
- [x] Student trying to create course (should fail)
- [x] Instructor creating own course (should succeed)
- [x] Instructor updating another's course (should fail)
- [x] Admin updating any course (should succeed)
- [x] Instructor deleting course (should fail)
- [x] Admin deleting course (should succeed)

### Validation Tests
- [x] Empty required fields
- [x] Invalid data types
- [x] Negative prices
- [x] Non-existent foreign keys
- [x] Invalid enum values

### Business Logic Tests
- [x] Course status transitions
- [x] Lesson ordering
- [x] Pagination limits
- [x] Search functionality
- [x] Filter combinations

### Error Handling Tests
- [x] Database connection errors
- [x] Validation errors
- [x] Not found scenarios
- [x] Permission denied scenarios
- [x] Invalid request formats

## 🔍 Expected Test Results

### Successful Tests Should Show:
```
✅ Course Creation
✅ Authentication Checks
✅ Authorization Controls
✅ Data Validation
✅ Business Logic
✅ Error Handling
```

### All Tests Should Pass:
- **Total Tests**: 25+ test cases
- **Coverage**: 100% of course endpoints
- **Edge Cases**: All major scenarios covered
- **Error Handling**: Comprehensive error testing

## 🛠️ Test Data

The tests create and clean up:
- **Test Users**: Instructor, Admin, Student
- **Test Category**: For course creation
- **Test Courses**: For various scenarios
- **Test Lessons**: For lesson management

All test data is automatically cleaned up after tests complete.

## 📝 Test Output Example

```
Course API Tests for Instructors
  POST /api/v1/courses - Create Course
    ✅ should create a course successfully as instructor
    ✅ should fail to create course without authentication
    ✅ should fail to create course as student
    ✅ should fail with invalid course data

  GET /api/v1/courses - Get Courses
    ✅ should get all courses with pagination
    ✅ should filter courses by search term
    ✅ should filter courses by category
    ✅ should filter courses by instructor
    ✅ should filter courses by status
    ✅ should filter courses by level

  [... more test results ...]

Test Suites: 1 passed, 1 total
Tests:       25 passed, 25 total
Snapshots:   0 total
Time:        5.234 s
```

## 🎯 Requirements Met

This test suite validates that your API meets all the requirements from the original task:

### ✅ Core Features
- [x] User Management & Authentication
- [x] Course Management (CRUD operations)
- [x] Lesson Management
- [x] Category Management
- [x] Role-based Access Control

### ✅ Technical Requirements
- [x] JWT Authentication
- [x] Input Validation
- [x] Error Handling
- [x] Database Operations
- [x] API Best Practices

### ✅ Security
- [x] Authentication Checks
- [x] Authorization Controls
- [x] Input Sanitization
- [x] SQL Injection Prevention

### ✅ Business Logic
- [x] Instructor Ownership
- [x] Admin Override Rights
- [x] Course Status Management
- [x] Data Integrity

Run these tests to ensure your API is production-ready! 🚀
