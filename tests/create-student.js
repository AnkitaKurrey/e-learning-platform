const axios = require('axios');

// Script to create a student user for testing
const BASE_URL = 'http://localhost:3000/api/v1';

async function createStudentUser() {
  try {
    console.log('Creating student user...');
    
    // Create student user using registration endpoint
    const createStudentResponse = await axios.post(`${BASE_URL}/auth/register`, {
      email: 'student@elearning.com',
      password: 'StudentPass123',
      firstName: 'Jane',
      lastName: 'Student',
      role: 'student'
    });
    
    console.log('✅ Student user created successfully');
    console.log('Student details:', createStudentResponse.data.data);
    
  } catch (error) {
    console.error('❌ Error creating student user:', error.response?.data || error.message);
  }
}

createStudentUser();
