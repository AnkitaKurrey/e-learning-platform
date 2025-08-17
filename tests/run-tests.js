const { exec } = require('child_process');
const path = require('path');

console.log('🚀 Starting Course API Tests for Instructors...\n');

// Run the course API tests
const testCommand = 'npm run test:courses';

exec(testCommand, { cwd: path.join(__dirname, '..') }, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ Test execution failed:', error);
    return;
  }
  
  if (stderr) {
    console.error('⚠️  Test warnings:', stderr);
  }
  
  console.log('📋 Test Results:');
  console.log(stdout);
  
  console.log('\n✅ Test execution completed!');
  console.log('\n📝 Test Summary:');
  console.log('- Course Creation (Authentication, Authorization, Validation)');
  console.log('- Course Retrieval (Pagination, Filtering, Search)');
  console.log('- Course Updates (Ownership, Admin Rights)');
  console.log('- Course Deletion (Admin Only)');
  console.log('- Lesson Management (CRUD Operations)');
  console.log('- Category Management');
  console.log('- Edge Cases and Error Handling');
});
