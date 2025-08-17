#!/bin/bash

# E-Learning Platform API - Manual Testing Script
# Course Management Tests for Instructors

echo "🚀 Starting Manual Course API Tests for Instructors"
echo "=================================================="
echo ""

# Base URL
BASE_URL="http://localhost:3000/api/v1"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test counter
PASSED=0
FAILED=0

# Function to print test results
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ PASS${NC} - $2"
        ((PASSED++))
    else
        echo -e "${RED}❌ FAIL${NC} - $2"
        ((FAILED++))
    fi
}

# Function to make API calls and check results
test_api() {
    local method=$1
    local endpoint=$2
    local data=$3
    local expected_status=$4
    local test_name=$5
    
    echo -e "${BLUE}Testing: $test_name${NC}"
    echo "Endpoint: $method $BASE_URL$endpoint"
    
    if [ -n "$data" ]; then
        echo "Data: $data"
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $TOKEN" \
            -d "$data" \
            "$BASE_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Authorization: Bearer $TOKEN" \
            "$BASE_URL$endpoint")
    fi
    
    # Extract status code (last line)
    status_code=$(echo "$response" | tail -n1)
    # Extract response body (all lines except last)
    response_body=$(echo "$response" | head -n -1)
    
    echo "Status: $status_code"
    echo "Response: $response_body"
    echo ""
    
    if [ "$status_code" -eq "$expected_status" ]; then
        print_result 0 "$test_name"
    else
        print_result 1 "$test_name (Expected: $expected_status, Got: $status_code)"
    fi
}

# Test without authentication
test_api_no_auth() {
    local method=$1
    local endpoint=$2
    local data=$3
    local expected_status=$4
    local test_name=$5
    
    echo -e "${BLUE}Testing: $test_name${NC}"
    echo "Endpoint: $method $BASE_URL$endpoint"
    
    if [ -n "$data" ]; then
        echo "Data: $data"
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Content-Type: application/json" \
            -d "$data" \
            "$BASE_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X $method \
            "$BASE_URL$endpoint")
    fi
    
    status_code=$(echo "$response" | tail -n1)
    response_body=$(echo "$response" | head -n -1)
    
    echo "Status: $status_code"
    echo "Response: $response_body"
    echo ""
    
    if [ "$status_code" -eq "$expected_status" ]; then
        print_result 0 "$test_name"
    else
        print_result 1 "$test_name (Expected: $expected_status, Got: $status_code)"
    fi
}

echo "📋 Test 1: Authentication Setup"
echo "==============================="

# Login as instructor to get token
echo "Logging in as instructor..."
login_response=$(curl -s -X POST \
    -H "Content-Type: application/json" \
    -d '{"email": "instructor@elearning.com", "password": "InstructorPass123"}' \
    "$BASE_URL/auth/login")

TOKEN=$(echo $login_response | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    echo -e "${GREEN}✅ Authentication successful${NC}"
    echo "Token: ${TOKEN:0:20}..."
else
    echo -e "${RED}❌ Authentication failed${NC}"
    echo "Response: $login_response"
    exit 1
fi

echo ""
echo "📋 Test 2: Public Endpoints (No Authentication Required)"
echo "========================================================"

# Test 2.1: Get all courses with pagination
test_api_no_auth "GET" "/courses?page=1&limit=10" "" 200 "Get courses with pagination"

# Test 2.2: Search courses
test_api_no_auth "GET" "/courses?search=Web Development" "" 200 "Search courses by title"

# Test 2.3: Filter courses by status
test_api_no_auth "GET" "/courses?status=published" "" 200 "Filter courses by status"

# Test 2.4: Filter courses by level
test_api_no_auth "GET" "/courses?level=beginner" "" 200 "Filter courses by level"

# Test 2.5: Get categories
test_api_no_auth "GET" "/categories" "" 200 "Get all categories"

# Test 2.6: Get specific course
test_api_no_auth "GET" "/courses/1" "" 200 "Get course by ID"

# Test 2.7: Get course with lessons
test_api_no_auth "GET" "/courses/1?includeLessons=true" "" 200 "Get course with lessons"

echo ""
echo "📋 Test 3: Authentication Tests"
echo "==============================="

# Test 3.1: Try to create course without authentication
test_api_no_auth "POST" "/courses" '{"title": "Unauthorized Course", "description": "This should fail", "price": 29.99}' 401 "Create course without authentication"

# Test 3.2: Try to update course without authentication
test_api_no_auth "PUT" "/courses/1" '{"title": "Unauthorized Update"}' 401 "Update course without authentication"

# Test 3.3: Try to delete course without authentication
test_api_no_auth "DELETE" "/courses/1" "" 401 "Delete course without authentication"

echo ""
echo "📋 Test 4: Course Management (Authenticated)"
echo "============================================"

# Test 4.1: Create a new course
test_api "POST" "/courses" '{
    "title": "Advanced JavaScript Programming",
    "description": "Master JavaScript with advanced concepts and best practices",
    "price": 79.99,
    "categoryId": 1,
    "level": "intermediate",
    "language": "English",
    "duration": 360
}' 201 "Create new course as instructor"

# Get the course ID from the response (assuming it's the latest created)
COURSE_ID=$(curl -s -X GET "$BASE_URL/courses?limit=1" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)

if [ -z "$COURSE_ID" ]; then
    COURSE_ID=1
fi

echo "Using course ID: $COURSE_ID"

# Test 4.2: Update the course
test_api "PUT" "/courses/$COURSE_ID" '{
    "title": "Advanced JavaScript Programming - Updated",
    "description": "Updated description with more content",
    "price": 89.99,
    "status": "published"
}' 200 "Update course as instructor"

# Test 4.3: Get the updated course
test_api "GET" "/courses/$COURSE_ID" "" 200 "Get updated course"

echo ""
echo "📋 Test 5: Lesson Management"
echo "============================"

# Test 5.1: Add a lesson to the course
test_api "POST" "/courses/$COURSE_ID/lessons" '{
    "title": "Introduction to Advanced JavaScript",
    "description": "Overview of advanced JavaScript concepts",
    "order": 1,
    "type": "video",
    "duration": 45
}' 201 "Add lesson to course"

# Test 5.2: Add another lesson
test_api "POST" "/courses/$COURSE_ID/lessons" '{
    "title": "Closures and Scope",
    "description": "Understanding JavaScript closures and scope",
    "order": 2,
    "type": "video",
    "duration": 60
}' 201 "Add second lesson to course"

# Test 5.3: Get course lessons
test_api "GET" "/courses/$COURSE_ID/lessons" "" 200 "Get course lessons"

# Get lesson ID (assuming it's the first lesson)
LESSON_ID=$(curl -s -X GET "$BASE_URL/courses/$COURSE_ID/lessons" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)

if [ -z "$LESSON_ID" ]; then
    LESSON_ID=1
fi

echo "Using lesson ID: $LESSON_ID"

# Test 5.4: Update lesson
test_api "PUT" "/courses/$COURSE_ID/lessons/$LESSON_ID" '{
    "title": "Introduction to Advanced JavaScript - Updated",
    "description": "Updated lesson description",
    "duration": 50
}' 200 "Update lesson"

# Test 5.5: Delete lesson
test_api "DELETE" "/courses/$COURSE_ID/lessons/$LESSON_ID" "" 200 "Delete lesson"

echo ""
echo "📋 Test 6: Edge Cases and Error Handling"
echo "========================================"

# Test 6.1: Invalid course ID
test_api "GET" "/courses/invalid-id" "" 400 "Invalid course ID format"

# Test 6.2: Non-existent course
test_api "GET" "/courses/99999" "" 404 "Non-existent course"

# Test 6.3: Invalid pagination
test_api_no_auth "GET" "/courses?page=invalid&limit=invalid" "" 200 "Invalid pagination parameters (should use defaults)"

# Test 6.4: Invalid course data
test_api "POST" "/courses" '{
    "title": "",
    "price": -10,
    "categoryId": 99999
}' 400 "Invalid course data (empty title, negative price, non-existent category)"

# Test 6.5: Try to update another instructor's course (should fail)
test_api "PUT" "/courses/2" '{"title": "Unauthorized Update"}' 403 "Update another instructor's course"

echo ""
echo "📋 Test 7: Admin Operations"
echo "==========================="

# Login as admin
echo "Logging in as admin..."
admin_login_response=$(curl -s -X POST \
    -H "Content-Type: application/json" \
    -d '{"email": "admin@elearning.com", "password": "AdminPass123"}' \
    "$BASE_URL/auth/login")

ADMIN_TOKEN=$(echo $admin_login_response | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$ADMIN_TOKEN" ]; then
    echo -e "${GREEN}✅ Admin authentication successful${NC}"
    
    # Test 7.1: Admin can update any course
    response=$(curl -s -w "\n%{http_code}" -X PUT \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d '{"title": "Admin Updated Course"}' \
        "$BASE_URL/courses/$COURSE_ID")
    
    status_code=$(echo "$response" | tail -n1)
    if [ "$status_code" -eq 200 ]; then
        print_result 0 "Admin can update any course"
    else
        print_result 1 "Admin can update any course"
    fi
    
    # Test 7.2: Admin can delete course
    response=$(curl -s -w "\n%{http_code}" -X DELETE \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        "$BASE_URL/courses/$COURSE_ID")
    
    status_code=$(echo "$response" | tail -n1)
    if [ "$status_code" -eq 200 ]; then
        print_result 0 "Admin can delete course"
    else
        print_result 1 "Admin can delete course"
    fi
else
    echo -e "${RED}❌ Admin authentication failed${NC}"
    print_result 1 "Admin operations"
fi

echo ""
echo "📋 Test 8: Health Check"
echo "======================="

# Test 8.1: Health endpoint
response=$(curl -s -w "\n%{http_code}" -X GET "http://localhost:3000/health")
status_code=$(echo "$response" | tail -n1)
response_body=$(echo "$response" | head -n -1)

if [ "$status_code" -eq 200 ]; then
    print_result 0 "Health check endpoint"
else
    print_result 1 "Health check endpoint"
fi

echo ""
echo "📋 Test Summary"
echo "==============="
echo -e "${GREEN}✅ Passed: $PASSED${NC}"
echo -e "${RED}❌ Failed: $FAILED${NC}"
echo -e "${BLUE}📊 Total: $((PASSED + FAILED))${NC}"

if [ $FAILED -eq 0 ]; then
    echo ""
    echo -e "${GREEN}🎉 All tests passed! Your API is working correctly.${NC}"
else
    echo ""
    echo -e "${YELLOW}⚠️  Some tests failed. Please check the errors above.${NC}"
fi

echo ""
echo "📝 Test Coverage Summary:"
echo "• ✅ Public endpoints (courses, categories)"
echo "• ✅ Authentication and authorization"
echo "• ✅ Course CRUD operations"
echo "• ✅ Lesson management"
echo "• ✅ Edge cases and error handling"
echo "• ✅ Admin operations"
echo "• ✅ Health check"

echo ""
echo "🚀 Manual testing completed!"
