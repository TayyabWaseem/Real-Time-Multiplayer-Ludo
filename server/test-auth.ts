// Test script to verify the Auth API endpoints (Signup, Login, Update)
// Run this with: npx ts-node test-auth.ts (while the server is running in another terminal)


const BASE_URL = "http://localhost:8000/api/auth";

async function runTests() {
  console.log("--- Starting API Tests (No Postman required) ---");

  // Create a random username so we don't hit "User already exists" on every run
  const testUser = {
    username: `player_${Date.now()}`,
    password: "password123",
    dob: "2000-01-01",
  };

  // 1. Test Signup
  console.log(`\n[1] Testing POST /signup for ${testUser.username}...`);
  try {
    const signupRes = await fetch(`${BASE_URL}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testUser),
    });
    const signupData = await signupRes.json();
    console.log(`Status: ${signupRes.status}`);
    console.log("Response:", signupData);
  } catch (err) {
    console.error("Signup failed to connect:", err);
  }

  // 2. Test Login
  console.log(`\n[2] Testing POST /login...`);
  try {
    const loginRes = await fetch(`${BASE_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUser.username,
        password: testUser.password,
      }),
    });
    const loginData = await loginRes.json();
    console.log(`Status: ${loginRes.status}`);
    console.log("Response:", loginData);
  } catch (err) {
    console.error("Login failed to connect:", err);
  }

  // 3. Test Update Profile
  console.log(`\n[3] Testing PUT /update-profile...`);
  try {
    // Note: your route is defined as /update-profile/:id, so we just pass "test" as the ID parameter
    // The controller actually reads the username from req.body.
    const updateRes = await fetch(`${BASE_URL}/update-profile/test`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUser.username,
        password: "newpassword456", // Change the password
        dob: "1999-12-31",          // Change the dob
      }),
    });
    const updateData = await updateRes.json();
    console.log(`Status: ${updateRes.status}`);
    console.log("Response:", updateData);
  } catch (err) {
    console.error("Update Profile failed to connect:", err);
  }

  console.log("\n--- Tests Complete ---");
}

runTests();
