const axios = require('axios');
const jwt = require('jsonwebtoken');

// Configuration
const BASE_URL = 'http://localhost:3000/api/v1';
const JWT_SECRET = 'test-secret-key-for-testing-only';

// Test data
const testData = {
  studentId: 1,
  instructorId: 2,
  courseId: 1,
  lessonId: 1
};

// Generate test tokens
const studentToken = jwt.sign(
  { userId: testData.studentId, email: 'student@test.com', role: 'student' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const instructorToken = jwt.sign(
  { userId: testData.instructorId, email: 'instructor@test.com', role: 'instructor' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

// Test results
let testResults = {
  passed: 0,
  failed: 0,
  total: 0
};

function logTest(name, passed, details = '') {
  testResults.total++;
  if (passed) {
    testResults.passed++;
    console.log(`✅ ${name} - PASSED`);
  } else {
    testResults.failed++;
    console.log(`❌ ${name} - FAILED`);
    if (details) {
      console.log(`   Details: ${details}`);
    }
  }
}

async function runTest(name, testFunction) {
  try {
    await testFunction();
    logTest(name, true);
  } catch (error) {
    logTest(name, false, error.message);
  }
}

// Test functions
async function testUpdateProgress() {
  const progressData = {
    isCompleted: true,
    timeSpent: 300,
    score: 85.5
  };

  const response = await axios.post(
    `${BASE_URL}/progress/${testData.courseId}/lessons/${testData.lessonId}`,
    progressData,
    {
      headers: {
        'Authorization': `Bearer ${studentToken}`,
        'Content-Type': 'application/json'
      }
    }
  );

  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }

  if (!response.data.success) {
    throw new Error('Expected success: true');
  }

  if (!response.data.data.isCompleted) {
    throw new Error('Expected isCompleted to be true');
  }
}

async function testUpdateProgressWithoutAuth() {
  try {
    await axios.post(
      `${BASE_URL}/progress/${testData.courseId}/lessons/${testData.lessonId}`,
      { isCompleted: true }
    );
    throw new Error('Expected 401 error');
  } catch (error) {
    if (error.response && error.response.status === 401) {
      return; // Expected
    }
    throw error;
  }
}

async function testUpdateProgressInvalidData() {
  try {
    await axios.post(
      `${BASE_URL}/progress/${testData.courseId}/lessons/${testData.lessonId}`,
      { isCompleted: true, score: 150 }, // Invalid score
      {
        headers: {
          'Authorization': `Bearer ${studentToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    throw new Error('Expected 400 error');
  } catch (error) {
    if (error.response && error.response.status === 400) {
      return; // Expected
    }
    throw error;
  }
}

async function testGetCourseProgress() {
  const response = await axios.get(
    `${BASE_URL}/progress/${testData.courseId}`,
    {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    }
  );

  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }

  if (!response.data.success) {
    throw new Error('Expected success: true');
  }

  if (!response.data.data.courseId) {
    throw new Error('Expected courseId in response');
  }
}

async function testGetCourseProgressWithoutAuth() {
  try {
    await axios.get(`${BASE_URL}/progress/${testData.courseId}`);
    throw new Error('Expected 401 error');
  } catch (error) {
    if (error.response && error.response.status === 401) {
      return; // Expected
    }
    throw error;
  }
}

async function testGetStudentProgressForInstructor() {
  const response = await axios.get(
    `${BASE_URL}/progress/courses/${testData.courseId}/students`,
    {
      headers: {
        'Authorization': `Bearer ${instructorToken}`
      }
    }
  );

  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }

  if (!response.data.success) {
    throw new Error('Expected success: true');
  }

  if (!Array.isArray(response.data.data)) {
    throw new Error('Expected data to be an array');
  }
}

async function testGetStudentProgressAsStudent() {
  try {
    await axios.get(
      `${BASE_URL}/progress/courses/${testData.courseId}/students`,
      {
        headers: {
          'Authorization': `Bearer ${studentToken}`
        }
      }
    );
    throw new Error('Expected 403 error');
  } catch (error) {
    if (error.response && error.response.status === 403) {
      return; // Expected
    }
    throw error;
  }
}

async function testInvalidCourseId() {
  try {
    await axios.get(
      `${BASE_URL}/progress/invalid-id`,
      {
        headers: {
          'Authorization': `Bearer ${studentToken}`
        }
      }
    );
    throw new Error('Expected 400 error');
  } catch (error) {
    if (error.response && error.response.status === 400) {
      return; // Expected
    }
    throw error;
  }
}

async function testInvalidLessonId() {
  try {
    await axios.post(
      `${BASE_URL}/progress/${testData.courseId}/lessons/invalid-id`,
      { isCompleted: true },
      {
        headers: {
          'Authorization': `Bearer ${studentToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    throw new Error('Expected 400 error');
  } catch (error) {
    if (error.response && error.response.status === 400) {
      return; // Expected
    }
    throw error;
  }
}

// Main test runner
async function runAllTests() {
  console.log('🚀 Starting Progress API Tests...\n');

  // Test Update Progress
  await runTest('Update Progress - Success', testUpdateProgress);
  await runTest('Update Progress - No Authentication', testUpdateProgressWithoutAuth);
  await runTest('Update Progress - Invalid Data', testUpdateProgressInvalidData);
  await runTest('Update Progress - Invalid Lesson ID', testInvalidLessonId);

  // Test Get Course Progress
  await runTest('Get Course Progress - Success', testGetCourseProgress);
  await runTest('Get Course Progress - No Authentication', testGetCourseProgressWithoutAuth);
  await runTest('Get Course Progress - Invalid Course ID', testInvalidCourseId);

  // Test Get Student Progress for Instructor
  await runTest('Get Student Progress for Instructor - Success', testGetStudentProgressForInstructor);
  await runTest('Get Student Progress for Instructor - Student Access', testGetStudentProgressAsStudent);

  // Summary
  console.log('\n📊 Test Summary:');
  console.log(`Total Tests: ${testResults.total}`);
  console.log(`Passed: ${testResults.passed}`);
  console.log(`Failed: ${testResults.failed}`);
  console.log(`Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`);

  if (testResults.failed === 0) {
    console.log('\n🎉 All tests passed!');
  } else {
    console.log('\n⚠️  Some tests failed. Please check the details above.');
  }
}

// Check if server is running
async function checkServer() {
  try {
    await axios.get(`${BASE_URL}/health`);
    console.log('✅ Server is running');
    return true;
  } catch (error) {
    console.log('❌ Server is not running. Please start the server first:');
    console.log('   npm run dev');
    return false;
  }
}

// Run tests
async function main() {
  const serverRunning = await checkServer();
  if (!serverRunning) {
    process.exit(1);
  }

  await runAllTests();
}

// Handle errors
process.on('unhandledRejection', (error) => {
  console.error('Unhandled rejection:', error);
  process.exit(1);
});

// Run the tests
main().catch(console.error);
