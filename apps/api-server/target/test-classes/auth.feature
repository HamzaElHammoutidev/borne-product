Feature: Authentication API Tests
  Background:
    * url baseUrl + '/api/auth'
    * configure headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' }

  Scenario: Health check endpoint
    Given path 'health'
    When method GET
    Then status 200
    And match response.success == true
    And match response.message == 'Auth service is healthy'
    And match response.data == '#notpresent'

  Scenario: Register new user successfully
    Given path 'register'
    And request {
      "email": "newuser@bizsecure.com",
      "password": "NewUserPass123!",
      "name": "New User",
      "businessName": "New Business"
    }
    When method POST
    Then status 201
    And match response.success == true
    And match response.message == 'Registration successful'
    And match response.data.user.email == "newuser@bizsecure.com"
    And match response.data.user.name == "New User"
    And match response.data.user.role == "admin"
    And match response.data.token != null
    And def authToken = response.data.token

  Scenario: Register user with existing email should fail
    Given path 'register'
    And request {
      "email": "newuser@bizsecure.com",
      "password": "AnotherPass123!",
      "name": "Another User",
      "businessName": "Another Business"
    }
    When method POST
    Then status 400
    And match response.success == false
    And match response.message contains 'User with this email already exists'

  Scenario: Register user with invalid email format
    Given path 'register'
    And request {
      "email": "invalid-email",
      "password": "ValidPass123!",
      "name": "Invalid Email User",
      "businessName": "Invalid Business"
    }
    When method POST
    Then status 400
    And match response.success == false

  Scenario: Register user with short password
    Given path 'register'
    And request {
      "email": "shortpass@bizsecure.com",
      "password": "123",
      "name": "Short Pass User",
      "businessName": "Short Business"
    }
    When method POST
    Then status 400
    And match response.success == false

  Scenario: Register user with missing required fields
    Given path 'register'
    And request {
      "email": "missing@bizsecure.com"
    }
    When method POST
    Then status 400
    And match response.success == false

  Scenario: Login with valid credentials
    Given path 'login'
    And request {
      "email": "newuser@bizsecure.com",
      "password": "NewUserPass123!"
    }
    When method POST
    Then status 200
    And match response.success == true
    And match response.message == 'Login successful'
    And match response.data.user.email == "newuser@bizsecure.com"
    And match response.data.user.name == "New User"
    And match response.data.user.role == "admin"
    And match response.data.token != null
    And def loginToken = response.data.token

  Scenario: Login with invalid email
    Given path 'login'
    And request {
      "email": "nonexistent@bizsecure.com",
      "password": "SomePass123!"
    }
    When method POST
    Then status 400
    And match response.success == false
    And match response.message contains 'Invalid email or password'

  Scenario: Login with invalid password
    Given path 'login'
    And request {
      "email": "newuser@bizsecure.com",
      "password": "WrongPassword123!"
    }
    When method POST
    Then status 400
    And match response.success == false
    And match response.message contains 'Invalid email or password'

  Scenario: Login with invalid email format
    Given path 'login'
    And request {
      "email": "invalid-email-format",
      "password": "ValidPass123!"
    }
    When method POST
    Then status 400
    And match response.success == false

  Scenario: Login with missing credentials
    Given path 'login'
    And request {
      "email": "test@bizsecure.com"
    }
    When method POST
    Then status 400
    And match response.success == false

  Scenario: Test multiple user registration and login flow
    # Register first user
    Given path 'register'
    And request {
      "email": "multiuser1@bizsecure.com",
      "password": "MultiUser1Pass123!",
      "name": "Multi User 1",
      "businessName": "Multi Business 1"
    }
    When method POST
    Then status 201
    And def user1Token = response.data.token

    # Register second user
    Given path 'register'
    And request {
      "email": "multiuser2@bizsecure.com",
      "password": "MultiUser2Pass123!",
      "name": "Multi User 2",
      "businessName": "Multi Business 2"
    }
    When method POST
    Then status 201
    And def user2Token = response.data.token

    # Login with first user
    Given path 'login'
    And request {
      "email": "multiuser1@bizsecure.com",
      "password": "MultiUser1Pass123!"
    }
    When method POST
    Then status 200
    And match response.data.user.email == "multiuser1@bizsecure.com"

    # Login with second user
    Given path 'login'
    And request {
      "email": "multiuser2@bizsecure.com",
      "password": "MultiUser2Pass123!"
    }
    When method POST
    Then status 200
    And match response.data.user.email == "multiuser2@bizsecure.com"

  Scenario: Test business registration flow
    Given path 'register'
    And request {
      "email": "businessowner@bizsecure.com",
      "password": "BusinessPass123!",
      "name": "Business Owner",
      "businessName": "My Awesome Business LLC"
    }
    When method POST
    Then status 201
    And match response.success == true
    And match response.data.user.name == "Business Owner"
    And match response.data.user.role == "admin"
    And match response.data.token != null

  Scenario: Test edge cases for registration
    # Test with very long name
    Given path 'register'
    And request {
      "email": "longname@bizsecure.com",
      "password": "LongNamePass123!",
      "name": "This is a very long name that exceeds normal limits and should be handled gracefully by the system",
      "businessName": "Long Name Business"
    }
    When method POST
    Then status 400

    # Test with special characters in name
    Given path 'register'
    And request {
      "email": "specialchars@bizsecure.com",
      "password": "SpecialCharsPass123!",
      "name": "José María O'Connor-Smith",
      "businessName": "Special Characters & Co."
    }
    When method POST
    Then status 201
    And match response.data.user.name == "José María O'Connor-Smith"

  Scenario: Test password complexity requirements
    # Test with weak password
    Given path 'register'
    And request {
      "email": "weakpass@bizsecure.com",
      "password": "weak",
      "name": "Weak Password User",
      "businessName": "Weak Business"
    }
    When method POST
    Then status 400

    # Test with strong password
    Given path 'register'
    And request {
      "email": "strongpass@bizsecure.com",
      "password": "StrongP@ssw0rd123!",
      "name": "Strong Password User",
      "businessName": "Strong Business"
    }
    When method POST
    Then status 201
