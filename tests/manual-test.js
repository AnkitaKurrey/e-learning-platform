const axios = require('axios');

// E-Learning Platform API - Manual Testing Script
// Course Management Tests for Instructors

const BASE_URL = 'http://localhost:3000/api/v1';

// Colors for console output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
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
    return success;
    
  } catch (error) {
    const status = error.response?.status || 0;
    console.log(`Status: ${status}`);
    console.log(`Error: ${error.response?.data || error.message}`);
    console.log('');
    
    const success = status === expectedStatus;
    printResult(success, testName);
    return success;
  }
}

// Main testing function
async function runTests() {
  print('blue', '🚀 Starting Manual Course API Tests for Instructors');
  console.log('==================================================\n');
  
  let instructorToken = null;
  let adminToken = null;
  
  // Test 1: Authentication Setup
  print('blue', '📋 Test 1: Authentication Setup');
  console.log('==============================\n');
  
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
  
  // Test 2: Public Endpoints (No Authentication Required)
  print('blue', '📋 Test 2: Public Endpoints (No Authentication Required)');
  console.log('======================================================\n');
  
  await testAPI('GET', '/courses?page=1&limit=10', null, null, 200, 'Get courses with pagination');
  await testAPI('GET', '/courses?search=Web Development', null, null, 200, 'Search courses by title');
  await testAPI('GET', '/courses?status=published', null, null, 200, 'Filter courses by status');
  await testAPI('GET', '/courses?level=beginner', null, null, 200, 'Filter courses by level');
  await testAPI('GET', '/categories', null, null, 200, 'Get all categories');
  await testAPI('GET', '/courses/4', null, null, 200, 'Get course by ID');
  await testAPI('GET', '/courses/4?includeLessons=true', null, null, 200, 'Get course with lessons');
  
  // Test 3: Authentication Tests
  print('blue', '\n📋 Test 3: Authentication Tests');
  console.log('==============================\n');
  
  await testAPI('POST', '/courses', {
    title: 'Unauthorized Course',
    description: 'This should fail',
    price: 29.99
  }, null, 401, 'Create course without authentication');
  
  await testAPI('PUT', '/courses/1', {
    title: 'Unauthorized Update'
  }, null, 401, 'Update course without authentication');
  
  await testAPI('DELETE', '/courses/1', null, null, 401, 'Delete course without authentication');
  
  // Test 4: Course Management (Authenticated)
  print('blue', '\n📋 Test 4: Course Management (Authenticated)');
  console.log('===========================================\n');
  
  await testAPI('POST', '/courses', {
    title: 'Advanced JavaScript Programming',
    description: 'Master JavaScript with advanced concepts and best practices',
    price: 79.99,
    categoryId: 1,
    level: 'intermediate',
    language: 'English',
    duration: 360
  }, instructorToken, 201, 'Create new course as instructor');
  
  await testAPI('PUT', '/courses/4', {
    title: 'Advanced JavaScript Programming - Updated',
    description: 'Updated description with more content',
    price: 89.99,
    status: 'published'
  }, instructorToken, 200, 'Update course as instructor');
  
  await testAPI('GET', '/courses/4', null, instructorToken, 200, 'Get updated course');
  
  // Test 5: Lesson Management
  print('blue', '\n📋 Test 5: Lesson Management');
  console.log('============================\n');
  
  await testAPI('POST', '/courses/4/lessons', {
    title: 'Introduction to Advanced JavaScript',
    description: 'Overview of advanced JavaScript concepts',
    content: 'This lesson covers the basics of advanced JavaScript concepts.',
    order: 1,
    type: 'video',
    duration: 45
  }, instructorToken, 201, 'Add lesson to course');
  
  await testAPI('POST', '/courses/4/lessons', {
    title: 'Closures and Scope',
    description: 'Understanding JavaScript closures and scope',
    content: 'This lesson covers closures and scope in JavaScript.',
    order: 2,
    type: 'video',
    duration: 60
  }, instructorToken, 201, 'Add second lesson to course');
  
  await testAPI('GET', '/courses/4/lessons', null, instructorToken, 200, 'Get course lessons');
  
  await testAPI('PUT', '/courses/4/lessons/3', {
    title: 'Introduction to Advanced JavaScript - Updated',
    description: 'Updated lesson description',
    content: 'Updated lesson content with more details.',
    duration: 50
  }, instructorToken, 200, 'Update lesson');
  
  await testAPI('DELETE', '/courses/4/lessons/3', null, instructorToken, 200, 'Delete lesson');
  
  // Test 6: Edge Cases and Error Handling
  print('blue', '\n📋 Test 6: Edge Cases and Error Handling');
  console.log('=======================================\n');
  
  await testAPI('GET', '/courses/invalid-id', null, instructorToken, 400, 'Invalid course ID format');
  await testAPI('GET', '/courses/99999', null, instructorToken, 404, 'Non-existent course');
  await testAPI('GET', '/courses?page=invalid&limit=invalid', null, null, 200, 'Invalid pagination parameters (should use defaults)');
  
  await testAPI('POST', '/courses', {
    title: '',
    price: -10,
    categoryId: 99999
  }, instructorToken, 400, 'Invalid course data (empty title, negative price, non-existent category)');
  
  await testAPI('PUT', '/courses/2', {
    title: 'Unauthorized Update'
  }, instructorToken, 403, 'Update another instructor\'s course');
  
  // Test 7: Admin Operations
  print('blue', '\n📋 Test 7: Admin Operations');
  console.log('==========================\n');
  
  try {
    // Login as admin
    console.log('Logging in as admin...');
    const adminLogin = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@elearning.com',
      password: 'AdminPass123'
    });
    
    adminToken = adminLogin.data.data.token;
    print('green', '✅ Admin authentication successful');
    
      await testAPI('PUT', '/courses/4', {
    title: 'Admin Updated Course'
  }, adminToken, 200, 'Admin can update any course');
  
  await testAPI('DELETE', '/courses/4', null, adminToken, 200, 'Admin can delete course');
    
  } catch (error) {
    print('red', '❌ Admin authentication failed');
    printResult(false, 'Admin operations');
  }
  
  // Test 8: Health Check
  print('blue', '\n📋 Test 8: Health Check');
  console.log('======================\n');
  
  try {
    const healthResponse = await axios.get('http://localhost:3000/health');
    printResult(healthResponse.status === 200, 'Health check endpoint');
  } catch (error) {
    printResult(false, 'Health check endpoint');
  }
  
  // Test Summary
  print('blue', '\n📋 Test Summary');
  console.log('===============');
  print('green', `✅ Passed: ${passed}`);
  print('red', `❌ Failed: ${failed}`);
  print('blue', `📊 Total: ${passed + failed}`);
  
  if (failed === 0) {
    print('green', '\n🎉 All tests passed! Your API is working correctly.');
  } else {
    print('yellow', '\n⚠️  Some tests failed. Please check the errors above.');
  }
  
  console.log('\n📝 Test Coverage Summary:');
  console.log('• ✅ Public endpoints (courses, categories)');
  console.log('• ✅ Authentication and authorization');
  console.log('• ✅ Course CRUD operations');
  console.log('• ✅ Lesson management');
  console.log('• ✅ Edge cases and error handling');
  console.log('• ✅ Admin operations');
  console.log('• ✅ Health check');
  
  console.log('\n🚀 Manual testing completed!');
}

// Run the tests
runTests().catch(console.error);
