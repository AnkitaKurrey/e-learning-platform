@echo off
setlocal enabledelayedexpansion

REM E-Learning Platform API - Manual Testing Script (Windows)
REM Course Management Tests for Instructors

echo 🚀 Starting Manual Course API Tests for Instructors
echo ==================================================
echo.

REM Base URL
set BASE_URL=http://localhost:3000/api/v1

REM Test counter
set PASSED=0
set FAILED=0

REM Function to print test results
:print_result
if %1==0 (
    echo ✅ PASS - %2
    set /a PASSED+=1
) else (
    echo ❌ FAIL - %2
    set /a FAILED+=1
)
goto :eof

REM Function to make API calls and check results
:test_api
set method=%1
set endpoint=%2
set data=%3
set expected_status=%4
set test_name=%5

echo 🧪 Testing: %test_name%
echo Endpoint: %method% %BASE_URL%%endpoint%

if not "%data%"=="" (
    echo Data: %data%
    for /f "tokens=*" %%i in ('curl -s -w "%%{http_code}" -X %method% -H "Content-Type: application/json" -H "Authorization: Bearer %TOKEN%" -d "%data%" "%BASE_URL%%endpoint%"') do set response=%%i
) else (
    for /f "tokens=*" %%i in ('curl -s -w "%%{http_code}" -X %method% -H "Authorization: Bearer %TOKEN%" "%BASE_URL%%endpoint%"') do set response=%%i
)

echo Response: %response%
echo.

REM Extract status code (last 3 characters)
set status_code=%response:~-3%

if "%status_code%"=="%expected_status%" (
    call :print_result 0 "%test_name%"
) else (
    call :print_result 1 "%test_name% (Expected: %expected_status%, Got: %status_code%)"
)
goto :eof

REM Test without authentication
:test_api_no_auth
set method=%1
set endpoint=%2
set data=%3
set expected_status=%4
set test_name=%5

echo 🧪 Testing: %test_name%
echo Endpoint: %method% %BASE_URL%%endpoint%

if not "%data%"=="" (
    echo Data: %data%
    for /f "tokens=*" %%i in ('curl -s -w "%%{http_code}" -X %method% -H "Content-Type: application/json" -d "%data%" "%BASE_URL%%endpoint%"') do set response=%%i
) else (
    for /f "tokens=*" %%i in ('curl -s -w "%%{http_code}" -X %method% "%BASE_URL%%endpoint%"') do set response=%%i
)

echo Response: %response%
echo.

REM Extract status code (last 3 characters)
set status_code=%response:~-3%

if "%status_code%"=="%expected_status%" (
    call :print_result 0 "%test_name%"
) else (
    call :print_result 1 "%test_name% (Expected: %expected_status%, Got: %status_code%)"
)
goto :eof

echo 📋 Test 1: Authentication Setup
echo ===============================

REM Login as instructor to get token
echo Logging in as instructor...
for /f "tokens=*" %%i in ('curl -s -X POST -H "Content-Type: application/json" -d "{\"email\": \"instructor@elearning.com\", \"password\": \"InstructorPass123\"}" "%BASE_URL%/auth/login"') do set login_response=%%i

REM Extract token (simplified for Windows)
set TOKEN=%login_response%
set TOKEN=!TOKEN:*"token":"=!
set TOKEN=!TOKEN:"}!
set TOKEN=!TOKEN:","=!

if not "%TOKEN%"=="" (
    echo ✅ Authentication successful
    echo Token: %TOKEN:~0,20%...
) else (
    echo ❌ Authentication failed
    echo Response: %login_response%
    exit /b 1
)

echo.
echo 📋 Test 2: Public Endpoints (No Authentication Required)
echo ========================================================

REM Test 2.1: Get all courses with pagination
call :test_api_no_auth GET "/courses?page=1&limit=10" "" 200 "Get courses with pagination"

REM Test 2.2: Search courses
call :test_api_no_auth GET "/courses?search=Web Development" "" 200 "Search courses by title"

REM Test 2.3: Filter courses by status
call :test_api_no_auth GET "/courses?status=published" "" 200 "Filter courses by status"

REM Test 2.4: Filter courses by level
call :test_api_no_auth GET "/courses?level=beginner" "" 200 "Filter courses by level"

REM Test 2.5: Get categories
call :test_api_no_auth GET "/categories" "" 200 "Get all categories"

REM Test 2.6: Get specific course
call :test_api_no_auth GET "/courses/1" "" 200 "Get course by ID"

REM Test 2.7: Get course with lessons
call :test_api_no_auth GET "/courses/1?includeLessons=true" "" 200 "Get course with lessons"

echo.
echo 📋 Test 3: Authentication Tests
echo ===============================

REM Test 3.1: Try to create course without authentication
call :test_api_no_auth POST "/courses" "{\"title\": \"Unauthorized Course\", \"description\": \"This should fail\", \"price\": 29.99}" 401 "Create course without authentication"

REM Test 3.2: Try to update course without authentication
call :test_api_no_auth PUT "/courses/1" "{\"title\": \"Unauthorized Update\"}" 401 "Update course without authentication"

REM Test 3.3: Try to delete course without authentication
call :test_api_no_auth DELETE "/courses/1" "" 401 "Delete course without authentication"

echo.
echo 📋 Test 4: Course Management (Authenticated)
echo ============================================

REM Test 4.1: Create a new course
call :test_api POST "/courses" "{\"title\": \"Advanced JavaScript Programming\", \"description\": \"Master JavaScript with advanced concepts\", \"price\": 79.99, \"categoryId\": 1, \"level\": \"intermediate\", \"language\": \"English\", \"duration\": 360}" 201 "Create new course as instructor"

REM Test 4.2: Update the course (using course ID 1 for simplicity)
call :test_api PUT "/courses/1" "{\"title\": \"Advanced JavaScript Programming - Updated\", \"description\": \"Updated description\", \"price\": 89.99, \"status\": \"published\"}" 200 "Update course as instructor"

REM Test 4.3: Get the updated course
call :test_api GET "/courses/1" "" 200 "Get updated course"

echo.
echo 📋 Test 5: Lesson Management
echo ============================

REM Test 5.1: Add a lesson to the course
call :test_api POST "/courses/1/lessons" "{\"title\": \"Introduction to Advanced JavaScript\", \"description\": \"Overview of advanced concepts\", \"order\": 1, \"type\": \"video\", \"duration\": 45}" 201 "Add lesson to course"

REM Test 5.2: Add another lesson
call :test_api POST "/courses/1/lessons" "{\"title\": \"Closures and Scope\", \"description\": \"Understanding closures\", \"order\": 2, \"type\": \"video\", \"duration\": 60}" 201 "Add second lesson to course"

REM Test 5.3: Get course lessons
call :test_api GET "/courses/1/lessons" "" 200 "Get course lessons"

REM Test 5.4: Update lesson (using lesson ID 1 for simplicity)
call :test_api PUT "/courses/1/lessons/1" "{\"title\": \"Introduction to Advanced JavaScript - Updated\", \"description\": \"Updated lesson description\", \"duration\": 50}" 200 "Update lesson"

REM Test 5.5: Delete lesson
call :test_api DELETE "/courses/1/lessons/1" "" 200 "Delete lesson"

echo.
echo 📋 Test 6: Edge Cases and Error Handling
echo ========================================

REM Test 6.1: Invalid course ID
call :test_api GET "/courses/invalid-id" "" 400 "Invalid course ID format"

REM Test 6.2: Non-existent course
call :test_api GET "/courses/99999" "" 404 "Non-existent course"

REM Test 6.3: Invalid pagination
call :test_api_no_auth GET "/courses?page=invalid&limit=invalid" "" 200 "Invalid pagination parameters (should use defaults)"

REM Test 6.4: Invalid course data
call :test_api POST "/courses" "{\"title\": \"\", \"price\": -10, \"categoryId\": 99999}" 400 "Invalid course data (empty title, negative price, non-existent category)"

REM Test 6.5: Try to update another instructor's course (should fail)
call :test_api PUT "/courses/2" "{\"title\": \"Unauthorized Update\"}" 403 "Update another instructor's course"

echo.
echo 📋 Test 7: Admin Operations
echo ===========================

REM Login as admin
echo Logging in as admin...
for /f "tokens=*" %%i in ('curl -s -X POST -H "Content-Type: application/json" -d "{\"email\": \"admin@elearning.com\", \"password\": \"AdminPass123\"}" "%BASE_URL%/auth/login"') do set admin_login_response=%%i

REM Extract admin token
set ADMIN_TOKEN=%admin_login_response%
set ADMIN_TOKEN=!ADMIN_TOKEN:*"token":"=!
set ADMIN_TOKEN=!ADMIN_TOKEN:"}!
set ADMIN_TOKEN=!ADMIN_TOKEN:","=!

if not "%ADMIN_TOKEN%"=="" (
    echo ✅ Admin authentication successful
    
    REM Test 7.1: Admin can update any course
    for /f "tokens=*" %%i in ('curl -s -w "%%{http_code}" -X PUT -H "Content-Type: application/json" -H "Authorization: Bearer %ADMIN_TOKEN%" -d "{\"title\": \"Admin Updated Course\"}" "%BASE_URL%/courses/1"') do set response=%%i
    set status_code=!response:~-3!
    if "!status_code!"=="200" (
        call :print_result 0 "Admin can update any course"
    ) else (
        call :print_result 1 "Admin can update any course"
    )
    
    REM Test 7.2: Admin can delete course
    for /f "tokens=*" %%i in ('curl -s -w "%%{http_code}" -X DELETE -H "Authorization: Bearer %ADMIN_TOKEN%" "%BASE_URL%/courses/1"') do set response=%%i
    set status_code=!response:~-3!
    if "!status_code!"=="200" (
        call :print_result 0 "Admin can delete course"
    ) else (
        call :print_result 1 "Admin can delete course"
    )
) else (
    echo ❌ Admin authentication failed
    call :print_result 1 "Admin operations"
)

echo.
echo 📋 Test 8: Health Check
echo =======================

REM Test 8.1: Health endpoint
for /f "tokens=*" %%i in ('curl -s -w "%%{http_code}" -X GET "http://localhost:3000/health"') do set response=%%i
set status_code=!response:~-3!

if "!status_code!"=="200" (
    call :print_result 0 "Health check endpoint"
) else (
    call :print_result 1 "Health check endpoint"
)

echo.
echo 📋 Test Summary
echo ===============
echo ✅ Passed: %PASSED%
echo ❌ Failed: %FAILED%
echo 📊 Total: %((PASSED + FAILED))%

if %FAILED%==0 (
    echo.
    echo 🎉 All tests passed! Your API is working correctly.
) else (
    echo.
    echo ⚠️  Some tests failed. Please check the errors above.
)

echo.
echo 📝 Test Coverage Summary:
echo • ✅ Public endpoints (courses, categories)
echo • ✅ Authentication and authorization
echo • ✅ Course CRUD operations
echo • ✅ Lesson management
echo • ✅ Edge cases and error handling
echo • ✅ Admin operations
echo • ✅ Health check

echo.
echo 🚀 Manual testing completed!
pause
