const axios = require('axios');

// Simple example: How to update course status
const BASE_URL = 'http://localhost:3000/api/v1';

async function updateCourseStatusExample() {
  console.log('🎓 Course Status Update Example');
  console.log('===============================\n');

  // Step 1: Login as instructor
  console.log('1️⃣ Logging in as instructor...');
  const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
    email: 'instructor@elearning.com',
    password: 'InstructorPass123'
  });
  
  const token = loginResponse.data.data.token;
  console.log('✅ Login successful\n');

  // Step 2: Create a course (if you don't have one)
  console.log('2️⃣ Creating a new course...');
  const createResponse = await axios.post(
    `${BASE_URL}/courses`,
    {
      title: 'My Course',
      description: 'A sample course',
      price: 29.99,
      categoryId: 1,
      status: 'draft'
    },
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }
  );
  
  const courseId = createResponse.data.data.id;
  console.log(`✅ Course created with ID: ${courseId}`);
  console.log(`   Initial status: ${createResponse.data.data.status}\n`);

  // Step 3: Update course status to published
  console.log('3️⃣ Updating course status to "published"...');
  const updateResponse = await axios.put(
    `${BASE_URL}/courses/${courseId}`,
    { status: 'published' },
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }
  );
  
  console.log('✅ Course status updated successfully!');
  console.log(`   New status: ${updateResponse.data.data.status}\n`);

  // Step 4: Update multiple fields including status
  console.log('4️⃣ Updating multiple fields...');
  const multiUpdateResponse = await axios.put(
    `${BASE_URL}/courses/${courseId}`,
    {
      status: 'archived',
      title: 'Updated Course Title',
      price: 49.99
    },
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }
  );
  
  console.log('✅ Multiple fields updated successfully!');
  console.log(`   Title: ${multiUpdateResponse.data.data.title}`);
  console.log(`   Status: ${multiUpdateResponse.data.data.status}`);
  console.log(`   Price: $${multiUpdateResponse.data.data.price}\n`);

  // Step 5: Cleanup - Delete the course
  console.log('5️⃣ Cleaning up - deleting the course...');
  await axios.delete(
    `${BASE_URL}/courses/${courseId}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }
  );
  console.log('✅ Course deleted successfully\n');

  console.log('📋 Summary:');
  console.log('===========');
  console.log('✅ Course status can be updated using PUT /courses/{id}');
  console.log('✅ Available statuses: draft, published, archived');
  console.log('✅ You can update status alone or with other fields');
  console.log('✅ Only course owner (instructor) or admin can update');
  
  console.log('\n📝 API Usage:');
  console.log('=============');
  console.log('PUT /api/v1/courses/{courseId}');
  console.log('Headers: Authorization: Bearer {token}');
  console.log('Body: { "status": "draft|published|archived" }');
}

// Run the example
updateCourseStatusExample().catch(console.error);
