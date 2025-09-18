Feature: Authentication Regression Tests
  Background:
    * url baseUrl + '/api/auth'
    * configure headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' }

  @regression
  Scenario: Complete user registration and login flow
    * def testUser = generateTestUser()
    
    # Register user
    Given path 'register'
    And request testUser
    When method POST
    Then status 201
    And match response.success == true
    And def registrationToken = response.data.token
    
    # Login with same credentials
    Given path 'login'
    And request {
      "email": testUser.email,
      "password": testUser.password
    }
    When method POST
    Then status 200
    And match response.success == true
    And def loginToken = response.data.token
    
    # Verify tokens are different (new session)
    And assert registrationToken != loginToken

  @regression
  Scenario: Test all seeded users login
    * def userTypes = ['admin', 'user', 'businessOwner', 'specialChars', 'concurrent', 'rateLimit', 'session']
    
    * def loginTest = function(userType) {
        var user = seededUsers[userType];
        var result = karate.call('auth.feature@login with seeded user', { user: user });
        return result.status == 200;
      }
    
    * def results = karate.map(userTypes, loginTest)
    * assert results.every(function(x) { return x == true })

  @regression
  Scenario: Test validation errors
    # Test invalid email format
    Given path 'register'
    And request {
      "email": "invalid-email-format",
      "password": "ValidPass123!",
      "name": "Invalid Email User",
      "businessName": "Invalid Business"
    }
    When method POST
    Then status 400
    And match response.success == false

    # Test short password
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

    # Test missing required fields
    Given path 'register'
    And request {
      "email": "missing@bizsecure.com"
    }
    When method POST
    Then status 400
    And match response.success == false

  @regression
  Scenario: Test duplicate email registration
    * def testUser = generateTestUser()
    
    # First registration
    Given path 'register'
    And request testUser
    When method POST
    Then status 201
    
    # Second registration with same email
    Given path 'register'
    And request testUser
    When method POST
    Then status 400
    And match response.success == false
    And match response.message contains 'User with this email already exists'

  @regression
  Scenario: Test login with invalid credentials
    # Test with non-existent email
    Given path 'login'
    And request {
      "email": "nonexistent@bizsecure.com",
      "password": "SomePass123!"
    }
    When method POST
    Then status 400
    And match response.success == false
    And match response.message contains 'Invalid email or password'

    # Test with wrong password
    * def adminUser = seededUsers.admin
    Given path 'login'
    And request {
      "email": adminUser.email,
      "password": "WrongPassword123!"
    }
    When method POST
    Then status 400
    And match response.success == false
    And match response.message contains 'Invalid email or password'

  @regression
  Scenario: Test edge cases
    # Test with very long name
    * def edgeCaseUser = generateEdgeCaseUser()
    Given path 'register'
    And request edgeCaseUser
    When method POST
    Then status 400

    # Test with special characters in name
    * def intlUser = generateInternationalUser()
    Given path 'register'
    And request intlUser
    When method POST
    Then status 201
    And match response.data.user.name == intlUser.name

  @regression
  Scenario: Test password complexity
    # Test weak passwords
    * def weakPasswordTest = function(password) {
        var result = karate.call('auth.feature@register with weak password', { password: password });
        return result.status == 400;
      }
    
    * def weakResults = karate.map(weakPasswords, weakPasswordTest)
    * assert weakResults.every(function(x) { return x == true })

    # Test strong passwords
    * def strongPasswordTest = function(password) {
        var result = karate.call('auth.feature@register with strong password', { password: password });
        return result.status == 201;
      }
    
    * def strongResults = karate.map(strongPasswords, strongPasswordTest)
    * assert strongResults.every(function(x) { return x == true })

  @regression
  Scenario: Test business registration variations
    # Register without business name
    * def testUser = generateTestUser()
    * def userWithoutBusiness = testUser
    * delete userWithoutBusiness.businessName
    
    Given path 'register'
    And request userWithoutBusiness
    When method POST
    Then status 201
    And match response.data.user.name == userWithoutBusiness.name

    # Register with very long business name
    * def longBusinessUser = generateTestUser()
    * longBusinessUser.businessName = 'This is a very long business name that might exceed normal database limits and should be handled appropriately by the system'
    
    Given path 'register'
    And request longBusinessUser
    When method POST
    Then status 400

  @regression
  Scenario: Test concurrent operations
    * def concurrentUser1 = generateConcurrentUser()
    * def concurrentUser2 = generateConcurrentUser()
    
    # Register two users concurrently
    Given path 'register'
    And request concurrentUser1
    When method POST
    Then status 201
    
    Given path 'register'
    And request concurrentUser2
    When method POST
    Then status 201
    
    # Login with both users
    Given path 'login'
    And request {
      "email": concurrentUser1.email,
      "password": concurrentUser1.password
    }
    When method POST
    Then status 200
    And def token1 = response.data.token
    
    Given path 'login'
    And request {
      "email": concurrentUser2.email,
      "password": concurrentUser2.password
    }
    When method POST
    Then status 200
    And def token2 = response.data.token
    
    # Verify tokens are different
    And assert token1 != token2
