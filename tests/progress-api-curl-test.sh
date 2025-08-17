#!/bin/bash

# Progress API Test Script using curl
# Make sure the server is running on localhost:3000

BASE_URL="http://localhost:3000/api/v1"
JWT_SECRET="test-secret-key-for-testing-only"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counters
PASSED=0
FAILED=0
TOTAL=0

# Function to log test results
log_test() {
    local test_name="$1"
    local passed="$2"
    local details="$3"
    
    TOTAL=$((TOTAL + 1))
    
    if [ "$passed" = true ]; then
        PASSED=$((PASSED + 1))
        echo -e "${GREEN}✅ $test_name - PASSED${NC}"
    else
        FAILED=$((FAILED + 1))
        echo -e "${RED}❌ $test_name - FAILED${NC}"
        if [ -n "$details" ]; then
            echo -e "   Details: $details"
        fi
    fi
}

# Function to run a test
run_test() {
    local test_name="$1"
    local curl_command="$2"
    local expected_status="$3"
    
    echo "Running: $test_name"
    
    # Run the curl command and capture output
    response=$(eval "$curl_command" 2>/dev/null)
    status_code=$?
    
    if [ $status_code -eq 0 ]; then
        # Extract HTTP status code from response
        http_status=$(echo "$response" | tail -n1)
        if [ "$http_status" = "$expected_status" ]; then
            log_test "$test_name" true
        else
            log_test "$test_name" false "Expected status $expected_status, got $http_status"
        fi
    else
        log_test "$test_name" false "Curl command failed with status $status_code"
    fi
}

echo -e "${YELLOW}🚀 Starting Progress API Tests with curl...${NC}\n"

# Test 1: Update Progress - No Authentication (should fail)
run_test "Update Progress - No Authentication" \
    "curl -s -w '%{http_code}' -X POST '$BASE_URL/progress/1/lessons/1' -H 'Content-Type: application/json' -d '{\"isCompleted\": true}'" \
    "401"

# Test 2: Get Course Progress - No Authentication (should fail)
run_test "Get Course Progress - No Authentication" \
    "curl -s -w '%{http_code}' -X GET '$BASE_URL/progress/1'" \
    "401"

# Test 3: Get Student Progress for Instructor - No Authentication (should fail)
run_test "Get Student Progress for Instructor - No Authentication" \
    "curl -s -w '%{http_code}' -X GET '$BASE_URL/progress/courses/1/students'" \
    "401"

# Test 4: Update Progress - Invalid JSON (should fail)
run_test "Update Progress - Invalid JSON" \
    "curl -s -w '%{http_code}' -X POST '$BASE_URL/progress/1/lessons/1' -H 'Content-Type: application/json' -d 'invalid json'" \
    "400"

# Test 5: Update Progress - Missing required field (should fail)
run_test "Update Progress - Missing isCompleted" \
    "curl -s -w '%{http_code}' -X POST '$BASE_URL/progress/1/lessons/1' -H 'Content-Type: application/json' -d '{\"timeSpent\": 300}'" \
    "400"

# Test 6: Update Progress - Invalid score range (should fail)
run_test "Update Progress - Invalid Score Range" \
    "curl -s -w '%{http_code}' -X POST '$BASE_URL/progress/1/lessons/1' -H 'Content-Type: application/json' -d '{\"isCompleted\": true, \"score\": 150}'" \
    "400"

# Test 7: Update Progress - Invalid timeSpent (should fail)
run_test "Update Progress - Invalid TimeSpent" \
    "curl -s -w '%{http_code}' -X POST '$BASE_URL/progress/1/lessons/1' -H 'Content-Type: application/json' -d '{\"isCompleted\": true, \"timeSpent\": -10}'" \
    "400"

# Test 8: Invalid Course ID format (should fail)
run_test "Get Course Progress - Invalid Course ID" \
    "curl -s -w '%{http_code}' -X GET '$BASE_URL/progress/invalid-id'" \
    "400"

# Test 9: Invalid Lesson ID format (should fail)
run_test "Update Progress - Invalid Lesson ID" \
    "curl -s -w '%{http_code}' -X POST '$BASE_URL/progress/1/lessons/invalid-id' -H 'Content-Type: application/json' -d '{\"isCompleted\": true}'" \
    "400"

# Test 10: Malformed Authorization header (should fail)
run_test "Update Progress - Malformed Authorization" \
    "curl -s -w '%{http_code}' -X POST '$BASE_URL/progress/1/lessons/1' -H 'Authorization: InvalidToken' -H 'Content-Type: application/json' -d '{\"isCompleted\": true}'" \
    "401"

echo -e "\n${YELLOW}📊 Test Summary:${NC}"
echo "Total Tests: $TOTAL"
echo -e "Passed: ${GREEN}$PASSED${NC}"
echo -e "Failed: ${RED}$FAILED${NC}"

if [ $FAILED -eq 0 ]; then
    echo -e "\n${GREEN}🎉 All tests passed!${NC}"
else
    echo -e "\n${YELLOW}⚠️  Some tests failed. This is expected if the server is not running or if there are no test users/courses in the database.${NC}"
fi

echo -e "\n${YELLOW}Note: These tests check error handling and validation. For full functionality tests, you need:${NC}"
echo "1. A running server (npm run dev)"
echo "2. Test data in the database (users, courses, lessons, enrollments)"
echo "3. Valid JWT tokens for authenticated requests"
echo -e "\n${YELLOW}To run authenticated tests, you would need to:${NC}"
echo "1. Create test users via the API"
echo "2. Generate valid JWT tokens"
echo "3. Create test courses and lessons"
echo "4. Enroll students in courses"
echo "5. Then test the progress endpoints with valid data"
