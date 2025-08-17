const axios = require('axios');

// E-Learning Platform API - Complete Manual Testing Script
// Enrollment Management Tests

const BASE_URL = 'http://localhost:3000/api/v1';

// Colors for console output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m'
};

// Test counters
let passed = 0;
let failed = 0;

// Helper function to print colored output
function print(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Helper function to print test results
function printResult(success, testName) {
  if (success) {
    print('green', `✅ PASS - ${testName}`);
    passed++;
  } else {
    print('red', `❌ FAIL - ${testName}`);
    failed++;
  }
}

// Helper function to make API calls
async function testAPI(method, endpoint, data = null, token = null, expectedStatus = 200, testName) {
  print('blue', `🧪 Testing: ${testName}`);
  console.log(`Endpoint: ${method} ${BASE_URL}${endpoint}`);
  
  if (data) {
    console.log(`Data: ${JSON.stringify(data)}`);
  }
  
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    console.log(`Status: ${response.status}`);
    console.log(`Response: ${JSON.stringify(response.data, null, 2)}`);
    console.log('');
    
    const success = response.status === expectedStatus;
    printResult(success, testName);
    return { success, data: response.data };
    
  } catch (error) {
    const status = error.response?.status || 0;
    console.log(`Status: ${status}`);
    console.log(`Error: ${JSON.stringify(error.response?.data || error.message, null, 2)}`);
    console.log('');
    
    const success = status === expectedStatus;
    printResult(success, testName);
    return { success, data: error.response?.data };
  }
}

// Main testing function
async function runCompleteEnrollmentTests() {
  print('magenta', '🚀 Starting Complete Manual Enrollment API Tests');
  console.log('==================================================\n');
  
  let studentToken = null;
  let instructorToken = null;
  let adminToken = null;
  let testCourseId = null;
  let instructorCourseId = null;
  
  // Test 1: Authentication Setup
  print('magenta', '📋 Test 1: Authentication Setup');
  console.log('==================================\n');
  
  try {
    // Login as student
    console.log('Logging in as student...');
    const studentLogin = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'student@elearning.com',
      password: 'StudentPass123'
    });
    
    studentToken = studentLogin.data.data.token;
    print('green', '✅ Student authentication successful');
    console.log(`Token: ${studentToken.substring(0, 20)}...\n`);
    
  } catch (error) {
    print('red', '❌ Student authentication failed');
    console.log(`Error: ${error.response?.data || error.message}\n`);
    return;
  }
  
  try {
    // Login as instructor
    console.log('Logging in as instructor...');
    const instructorLogin = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'instructor@elearning.com',
      password: 'InstructorPass123'
    });
    
    instructorToken = instructorLogin.data.data.token;
    print('green', '✅ Instructor authentication successful');
    console.log(`Token: ${instructorToken.substring(0, 20)}...\n`);
    
  } catch (error) {
    print('red', '❌ Instructor authentication failed');
    console.log(`Error: ${error.response?.data || error.message}\n`);
    return;
  }
  
  try {
    // Login as admin
    console.log('Logging in as admin...');
    const adminLogin = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@elearning.com',
      password: 'AdminPass123'
    });
    
    adminToken = adminLogin.data.data.token;
    print('green', '✅ Admin authentication successful');
    console.log(`Token: ${adminToken.substring(0, 20)}...\n`);
    
  } catch (error) {
    print('red', '❌ Admin authentication failed');
    console.log(`Error: ${error.response?.data || error.message}\n`);
    return;
  }
  
  // Test 2: Get Available Courses for Enrollment
  print('magenta', '📋 Test 2: Get Available Courses for Enrollment');
  console.log('==================================================\n');
  
  const coursesResponse = await testAPI('GET', '/courses?status=published&limit=5', null, null, 200, 'Get published courses for enrollment');
  if (coursesResponse.success && coursesResponse.data.data && coursesResponse.data.data.courses && coursesResponse.data.data.courses.length > 0) {
    testCourseId = coursesResponse.data.data.courses[0].id;
    print('cyan', `📝 Selected course ID for testing: ${testCourseId}`);
  }
  
  // Test 3: Student Enrollment Operations
  print('magenta', '\n📋 Test 3: Student Enrollment Operations');
  console.log('============================================\n');
  
  if (testCourseId) {
    // Test enrollment without authentication
    await testAPI('POST', '/enrollments', {
      courseId: testCourseId
    }, null, 401, 'Enroll without authentication');
    
    // Test enrollment with invalid course ID
    await testAPI('POST', '/enrollments', {
      courseId: 99999
    }, studentToken, 404, 'Enroll in non-existent course');
    
    // Test enrollment with invalid course ID format
    await testAPI('POST', '/enrollments', {
      courseId: 'invalid'
    }, studentToken, 400, 'Enroll with invalid course ID format');
    
    // Test enrollment with missing courseId
    await testAPI('POST', '/enrollments', {
      someOtherField: 'value'
    }, studentToken, 400, 'Enroll without courseId');
    
    // Test successful enrollment
    const enrollResponse = await testAPI('POST', '/enrollments', {
      courseId: testCourseId
    }, studentToken, 201, 'Enroll in course successfully');
    
    // Test duplicate enrollment
    await testAPI('POST', '/enrollments', {
      courseId: testCourseId
    }, studentToken, 409, 'Duplicate enrollment (should fail)');
  }
  
  // Test 4: Get My Enrolled Courses
  print('magenta', '\n📋 Test 4: Get My Enrolled Courses');
  console.log('=====================================\n');
  
  // Test without authentication
  await testAPI('GET', '/enrollments/my-courses', null, null, 401, 'Get my courses without authentication');
  
  // Test with authentication
  await testAPI('GET', '/enrollments/my-courses', null, studentToken, 200, 'Get my enrolled courses');
  
  // Test with instructor token (should work but return empty if no enrollments)
  await testAPI('GET', '/enrollments/my-courses', null, instructorToken, 200, 'Get instructor\'s enrolled courses');
  
  // Test 5: Unenrollment Operations
  print('magenta', '\n📋 Test 5: Unenrollment Operations');
  console.log('=====================================\n');
  
  if (testCourseId) {
    // Test unenrollment without authentication
    await testAPI('DELETE', `/enrollments/${testCourseId}`, null, null, 401, 'Unenroll without authentication');
    
    // Test unenrollment from non-existent course
    await testAPI('DELETE', '/enrollments/99999', null, studentToken, 404, 'Unenroll from non-existent course');
    
    // Test unenrollment with invalid course ID format
    await testAPI('DELETE', '/enrollments/invalid', null, studentToken, 400, 'Unenroll with invalid course ID format');
    
    // Test successful unenrollment
    await testAPI('DELETE', `/enrollments/${testCourseId}`, null, studentToken, 200, 'Unenroll from course successfully');
    
    // Test unenrollment from already unenrolled course
    await testAPI('DELETE', `/enrollments/${testCourseId}`, null, studentToken, 404, 'Unenroll from already unenrolled course');
    
    // Re-enroll for further testing
    await testAPI('POST', '/enrollments', {
      courseId: testCourseId
    }, studentToken, 201, 'Re-enroll for further testing');
  }
  
  // Test 6: Instructor Course Management
  print('magenta', '\n📋 Test 6: Instructor Course Management');
  console.log('===========================================\n');
  
  if (testCourseId) {
    // Test get course students without authentication
    await testAPI('GET', `/enrollments/courses/${testCourseId}/students`, null, null, 401, 'Get course students without authentication');
    
    // Test get course students with student token (should fail - instructor required)
    await testAPI('GET', `/enrollments/courses/${testCourseId}/students`, null, studentToken, 403, 'Get course students as student (should fail)');
    
    // Test get course students with instructor token for course they don't own
    await testAPI('GET', `/enrollments/courses/${testCourseId}/students`, null, instructorToken, 404, 'Get students for course instructor doesn\'t own');
    
    // Test get course students with invalid course ID
    await testAPI('GET', '/enrollments/courses/99999/students', null, instructorToken, 404, 'Get students for non-existent course');
    
    // Test get course students with invalid course ID format
    await testAPI('GET', '/enrollments/courses/invalid/students', null, instructorToken, 400, 'Get students with invalid course ID format');
  }
  
  // Test 7: Create Instructor's Own Course and Test Student Management
  print('magenta', '\n📋 Test 7: Create Instructor\'s Own Course and Test Student Management');
  console.log('======================================================================\n');
  
  // Create a new course as instructor
  const createCourseResponse = await testAPI('POST', '/courses', {
    title: 'Test Course for Enrollment Testing',
    description: 'A test course to verify enrollment functionality',
    price: 29.99,
    categoryId: 1,
    level: 'beginner',
    language: 'English',
    duration: 120,
    status: 'published'
  }, instructorToken, 201, 'Create test course as instructor');
  
  if (createCourseResponse.success) {
    instructorCourseId = createCourseResponse.data.data.id;
    print('cyan', `📝 Created instructor course ID: ${instructorCourseId}`);
    
    // Enroll student in instructor's course
    await testAPI('POST', '/enrollments', {
      courseId: instructorCourseId
    }, studentToken, 201, 'Enroll student in instructor\'s course');
    
    // Get students for instructor's course
    await testAPI('GET', `/enrollments/courses/${instructorCourseId}/students`, null, instructorToken, 200, 'Get students for instructor\'s own course');
    
    // Test with admin token (should work now)
    await testAPI('GET', `/enrollments/courses/${instructorCourseId}/students`, null, adminToken, 200, 'Get course students as admin');
  }
  
  // Test 8: Enrollment Analytics
  print('magenta', '\n📋 Test 8: Enrollment Analytics');
  console.log('================================\n');
  
  // Test analytics without authentication
  await testAPI('GET', '/enrollments/analytics/my-courses', null, null, 401, 'Get analytics without authentication');
  
  // Test analytics with student token (should fail - instructor required)
  await testAPI('GET', '/enrollments/analytics/my-courses', null, studentToken, 403, 'Get analytics as student (should fail)');
  
  // Test analytics with instructor token (should work now)
  await testAPI('GET', '/enrollments/analytics/my-courses', null, instructorToken, 200, 'Get enrollment analytics as instructor');
  
  // Test analytics with admin token (should work)
  await testAPI('GET', '/enrollments/analytics/my-courses', null, adminToken, 200, 'Get enrollment analytics as admin');
  
  // Test 9: Edge Cases and Error Handling
  print('magenta', '\n📋 Test 9: Edge Cases and Error Handling');
  console.log('==========================================\n');
  
  // Test enrollment with invalid token
  await testAPI('POST', '/enrollments', {
    courseId: 1
  }, 'invalid-token', 401, 'Enroll with invalid token');
  
  // Test malformed JSON
  try {
    print('blue', '🧪 Testing: Malformed JSON in enrollment request');
    console.log(`Endpoint: POST ${BASE_URL}/enrollments`);
    console.log('Data: { "courseId": 1, }'); // Invalid JSON
    
    const response = await axios({
      method: 'POST',
      url: `${BASE_URL}/enrollments`,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      data: '{ "courseId": 1, }' // Malformed JSON
    });
    
    printResult(false, 'Malformed JSON in enrollment request');
  } catch (error) {
    const success = error.response?.status === 400;
    printResult(success, 'Malformed JSON in enrollment request');
    console.log(`Status: ${error.response?.status}`);
    console.log(`Error: ${JSON.stringify(error.response?.data, null, 2)}`);
    console.log('');
  }
  
  // Test 10: Performance and Load Testing (Basic)
  print('magenta', '\n📋 Test 10: Performance and Load Testing (Basic)');
  console.log('==================================================\n');
  
  if (testCourseId) {
    const startTime = Date.now();
    await testAPI('GET', '/enrollments/my-courses', null, studentToken, 200, 'Performance test - Get my courses');
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    print('cyan', `⏱️  Response time: ${responseTime}ms`);
    if (responseTime < 1000) {
      print('green', '✅ Response time is acceptable (< 1 second)');
    } else {
      print('yellow', '⚠️  Response time is slow (> 1 second)');
    }
  }
  
  // Test 11: Multiple Student Enrollments
  print('magenta', '\n📋 Test 11: Multiple Student Enrollments');
  console.log('==========================================\n');
  
  if (instructorCourseId) {
    // Create another student user
    try {
      const newStudentResponse = await axios.post(`${BASE_URL}/auth/register`, {
        email: 'student2@elearning.com',
        password: 'StudentPass123',
        firstName: 'John',
        lastName: 'Student2',
        role: 'student'
      });
      
      const newStudentToken = newStudentResponse.data.data.token;
      print('green', '✅ Second student created successfully');
      
      // Enroll second student
      await testAPI('POST', '/enrollments', {
        courseId: instructorCourseId
      }, newStudentToken, 201, 'Enroll second student in course');
      
      // Get students for instructor's course (should show 2 students now)
      await testAPI('GET', `/enrollments/courses/${instructorCourseId}/students`, null, instructorToken, 200, 'Get students for instructor\'s course (2 students)');
      
      // Unenroll second student
      await testAPI('DELETE', `/enrollments/${instructorCourseId}`, null, newStudentToken, 200, 'Unenroll second student');
      
    } catch (error) {
      print('yellow', '⚠️  Could not create second student for testing');
    }
  }
  
  // Test 12: Cleanup
  print('magenta', '\n📋 Test 12: Cleanup');
  console.log('==================\n');
  
  if (instructorCourseId) {
    // Unenroll student from instructor's course
    await testAPI('DELETE', `/enrollments/${instructorCourseId}`, null, studentToken, 200, 'Cleanup - Unenroll from instructor\'s course');
    
    // Delete the test course using admin token
    await testAPI('DELETE', `/courses/${instructorCourseId}`, null, adminToken, 200, 'Cleanup - Delete test course as admin');
  }
  
  if (testCourseId) {
    // Final unenrollment
    await testAPI('DELETE', `/enrollments/${testCourseId}`, null, studentToken, 200, 'Cleanup - Final unenrollment');
  }
  
  // Test Summary
  print('magenta', '\n📋 Complete Enrollment API Test Summary');
  console.log('==========================================');
  print('green', `✅ Passed: ${passed}`);
  print('red', `❌ Failed: ${failed}`);
  print('blue', `📊 Total: ${passed + failed}`);
  
  if (failed === 0) {
    print('green', '\n🎉 All enrollment tests passed! Your enrollment API is working correctly.');
  } else {
    print('yellow', '\n⚠️  Some enrollment tests failed. Please check the errors above.');
  }
  
  console.log('\n📝 Complete Enrollment API Test Coverage Summary:');
  console.log('• ✅ Student enrollment operations');
  console.log('• ✅ Course unenrollment operations');
  console.log('• ✅ Get enrolled courses');
  console.log('• ✅ Instructor course student management');
  console.log('• ✅ Admin access to course students');
  console.log('• ✅ Enrollment analytics');
  console.log('• ✅ Multiple student enrollments');
  console.log('• ✅ Authentication and authorization');
  console.log('• ✅ Error handling and edge cases');
  console.log('• ✅ Performance testing');
  console.log('• ✅ Data cleanup');
  
  console.log('\n🚀 Complete enrollment API manual testing completed!');
}

// Run the tests
runCompleteEnrollmentTests().catch(console.error);
