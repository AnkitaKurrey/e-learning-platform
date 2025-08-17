# Manual Testing Guide for E-Learning Platform API

This guide provides comprehensive manual testing instructions for the course-related APIs for instructors.

## 🚀 Quick Start

### Prerequisites
1. **Server Running**: Make sure your API server is running (`npm run dev`)
2. **Database**: Ensure SQL Server is connected and accessible
3. **Dependencies**: Install axios if not already installed (`npm install axios`)

### Running Manual Tests

#### Option 1: Node.js Script (Recommended)
```bash
npm run test:manual
```

#### Option 2: Bash Script (Linux/Mac)
```bash
chmod +x tests/manual-test-script.sh
./tests/manual-test-script.sh
```

#### Option 3: Windows Batch File
```bash
tests/manual-test-script.bat
```

## 📋 Test Coverage

### 1. Authentication Setup
- ✅ Login as instructor
- ✅ Get JWT token for authenticated requests

### 2. Public Endpoints (No Authentication Required)
- ✅ **GET /api/v1/courses** - Get courses with pagination
- ✅ **GET /api/v1/courses?search=** - Search courses by title
- ✅ **GET /api/v1/courses?status=** - Filter courses by status
- ✅ **GET /api/v1/courses?level=** - Filter courses by level
- ✅ **GET /api/v1/categories** - Get all categories
- ✅ **GET /api/v1/courses/:id** - Get course by ID
- ✅ **GET /api/v1/courses/:id?includeLessons=true** - Get course with lessons

### 3. Authentication Tests
- ✅ **POST /api/v1/courses** - Create course without auth (should fail)
- ✅ **PUT /api/v1/courses/:id** - Update course without auth (should fail)
- ✅ **DELETE /api/v1/courses/:id** - Delete course without auth (should fail)

### 4. Course Management (Authenticated)
- ✅ **POST /api/v1/courses** - Create new course as instructor
- ✅ **PUT /api/v1/courses/:id** - Update course as instructor
- ✅ **GET /api/v1/courses/:id** - Get updated course

### 5. Lesson Management
- ✅ **POST /api/v1/courses/:id/lessons** - Add lesson to course
- ✅ **GET /api/v1/courses/:id/lessons** - Get course lessons
- ✅ **PUT /api/v1/courses/:courseId/lessons/:lessonId** - Update lesson
- ✅ **DELETE /api/v1/courses/:courseId/lessons/:lessonId** - Delete lesson

### 6. Edge Cases and Error Handling
- ✅ Invalid course ID format
- ✅ Non-existent course
- ✅ Invalid pagination parameters
- ✅ Invalid course data (empty title, negative price, non-existent category)
- ✅ Unauthorized course updates

### 7. Admin Operations
- ✅ Admin authentication
- ✅ Admin can update any course
- ✅ Admin can delete course

### 8. Health Check
- ✅ **GET /health** - Health check endpoint

## 🧪 Individual Test Commands

### Authentication
```bash
# Login as instructor
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "instructor@elearning.com", "password": "InstructorPass123"}'

# Login as admin
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@elearning.com", "password": "AdminPass123"}'
```

### Public Endpoints
```bash
# Get all courses
curl http://localhost:3000/api/v1/courses?page=1&limit=10

# Search courses
curl "http://localhost:3000/api/v1/courses?search=Web Development"

# Filter by status
curl "http://localhost:3000/api/v1/courses?status=published"

# Filter by level
curl "http://localhost:3000/api/v1/courses?level=beginner"

# Get categories
curl http://localhost:3000/api/v1/categories

# Get specific course
curl http://localhost:3000/api/v1/courses/1

# Get course with lessons
curl "http://localhost:3000/api/v1/courses/1?includeLessons=true"
```

### Course Management (Authenticated)
```bash
# Create course (replace TOKEN with actual JWT token)
curl -X POST http://localhost:3000/api/v1/courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "title": "Advanced JavaScript Programming",
    "description": "Master JavaScript with advanced concepts",
    "price": 79.99,
    "categoryId": 1,
    "level": "intermediate",
    "language": "English",
    "duration": 360
  }'

# Update course
curl -X PUT http://localhost:3000/api/v1/courses/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "title": "Updated Course Title",
    "description": "Updated description",
    "price": 89.99,
    "status": "published"
  }'
```

### Lesson Management
```bash
# Add lesson
curl -X POST http://localhost:3000/api/v1/courses/1/lessons \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "title": "Introduction to Advanced JavaScript",
    "description": "Overview of advanced concepts",
    "order": 1,
    "type": "video",
    "duration": 45
  }'

# Get lessons
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3000/api/v1/courses/1/lessons

# Update lesson
curl -X PUT http://localhost:3000/api/v1/courses/1/lessons/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "title": "Updated Lesson Title",
    "description": "Updated lesson description",
    "duration": 50
  }'

# Delete lesson
curl -X DELETE http://localhost:3000/api/v1/courses/1/lessons/1 \
  -H "Authorization: Bearer TOKEN"
```

### Error Handling Tests
```bash
# Invalid course ID
curl http://localhost:3000/api/v1/courses/invalid-id

# Non-existent course
curl http://localhost:3000/api/v1/courses/99999

# Invalid pagination
curl "http://localhost:3000/api/v1/courses?page=invalid&limit=invalid"

# Invalid course data
curl -X POST http://localhost:3000/api/v1/courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "title": "",
    "price": -10,
    "categoryId": 99999
  }'
```

## 📊 Expected Results

### Successful Responses
- **200 OK**: GET requests, successful updates
- **201 Created**: Successful POST requests
- **204 No Content**: Successful DELETE requests

### Error Responses
- **400 Bad Request**: Invalid data, malformed requests
- **401 Unauthorized**: Missing or invalid authentication
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource doesn't exist
- **422 Unprocessable Entity**: Validation errors

### Response Format
```json
{
  "success": true,
  "data": {
    // Response data
  }
}
```

Error Response:
```json
{
  "success": false,
  "error": {
    "message": "Error description"
  }
}
```

## 🔍 Testing Checklist

### Before Running Tests
- [ ] Server is running on port 3000
- [ ] Database is connected
- [ ] Sample data is seeded
- [ ] curl or axios is available

### During Testing
- [ ] All public endpoints return 200
- [ ] Authentication endpoints work correctly
- [ ] Protected endpoints require valid JWT
- [ ] CRUD operations work as expected
- [ ] Error handling works properly
- [ ] Admin operations work correctly

### After Testing
- [ ] All tests pass
- [ ] No unexpected errors
- [ ] Data integrity maintained
- [ ] Performance is acceptable

## 🐛 Troubleshooting

### Common Issues

1. **Connection Refused**
   - Ensure server is running: `npm run dev`
   - Check port 3000 is available

2. **Authentication Failed**
   - Verify user credentials in seeder
   - Check JWT_SECRET in .env

3. **Database Errors**
   - Ensure SQL Server is running
   - Check database connection settings
   - Verify database exists

4. **Validation Errors**
   - Check request data format
   - Verify required fields are provided
   - Ensure data types are correct

### Debug Commands
```bash
# Check server status
curl http://localhost:3000/health

# Check database connection
npm run db:reset

# View server logs
# Check the terminal where npm run dev is running
```

## 📝 Test Results Template

```
Test Summary:
✅ Passed: X
❌ Failed: Y
📊 Total: Z

Coverage:
- Public endpoints: ✅/❌
- Authentication: ✅/❌
- Course CRUD: ✅/❌
- Lesson management: ✅/❌
- Error handling: ✅/❌
- Admin operations: ✅/❌
- Health check: ✅/❌

Issues Found:
1. [Description of issue]
2. [Description of issue]

Recommendations:
1. [Recommendation]
2. [Recommendation]
```

## 🎯 Success Criteria

Your API is working correctly if:
- ✅ All tests pass
- ✅ No unexpected errors
- ✅ Response formats are consistent
- ✅ Authentication works properly
- ✅ Authorization is enforced
- ✅ Error handling is comprehensive
- ✅ Data validation works
- ✅ Performance is acceptable

## 🚀 Next Steps

After successful manual testing:
1. Document any issues found
2. Fix any failing tests
3. Run automated tests if available
4. Deploy to staging environment
5. Perform integration testing
6. Deploy to production

---

**Happy Testing! 🎉**
