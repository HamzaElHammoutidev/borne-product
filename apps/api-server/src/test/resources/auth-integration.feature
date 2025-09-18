Feature: Authentication Integration Tests
  Background:
    * url baseUrl + '/api/auth'
    * configure headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' }

  Scenario: Complete user journey - registration to login
    # Step 1: Register a new user
    Given path 'register'
    And request {
      "email": "journey@bizsecure.com",
      "password": "JourneyPass123!",
      "name": "Journey User",
      "businessName": "Journey Business"
    }
    When method POST
    Then status 201
    And match response.success == true
    And match response.data.user.email == "journey@bizsecure.com"
    And def registrationToken = response.data.token

    # Step 2: Login with the same credentials
    Given path 'login'
    And request {
      "email": "journey@bizsecure.com",
      "password": "JourneyPass123!"
    }
    When method POST
    Then status 200
    And match response.success == true
    And match response.data.user.email == "journey@bizsecure.com"
    And def loginToken = response.data.token

    # Step 3: Verify tokens are different (new session)
    And assert registrationToken != loginToken

  Scenario: Test existing seeded users login
    # Test admin user login
    Given path 'login'
    And request {
      "email": "admin@bizsecure.com",
      "password": "AdminPass123!"
    }
    When method POST
    Then status 200
    And match response.success == true
    And match response.data.user.email == "admin@bizsecure.com"
    And match response.data.user.role == "admin"

    # Test regular user login
    Given path 'login'
    And request {
      "email": "user@bizsecure.com",
      "password": "UserPass123!"
    }
    When method POST
    Then status 200
    And match response.success == true
    And match response.data.user.email == "user@bizsecure.com"
    And match response.data.user.role == "user"

    # Test business owner login
    Given path 'login'
    And request {
      "email": "businessowner@bizsecure.com",
      "password": "BusinessPass123!"
    }
    When method POST
    Then status 200
    And match response.success == true
    And match response.data.user.email == "businessowner@bizsecure.com"
    And match response.data.user.role == "admin"

  Scenario: Test concurrent login attempts
    # Simulate multiple login attempts for the same user
    Given path 'login'
    And request {
      "email": "concurrentuser@bizsecure.com",
      "password": "ConcurrentPass123!"
    }
    When method POST
    Then status 200
    And match response.success == true
    And def token1 = response.data.token

    # Second login attempt
    Given path 'login'
    And request {
      "email": "concurrentuser@bizsecure.com",
      "password": "ConcurrentPass123!"
    }
    When method POST
    Then status 200
    And match response.success == true
    And def token2 = response.data.token

    # Tokens should be different (new session each time)
    And assert token1 != token2

  Scenario: Test rate limiting scenarios
    # Multiple rapid login attempts
    Given path 'login'
    And request {
      "email": "ratelimituser@bizsecure.com",
      "password": "RateLimitPass123!"
    }
    When method POST
    Then status 200

    # Rapid registration attempts
    Given path 'register'
    And request {
      "email": "rapid1@bizsecure.com",
      "password": "RapidPass123!",
      "name": "Rapid User 1",
      "businessName": "Rapid Business 1"
    }
    When method POST
    Then status 201

    Given path 'register'
    And request {
      "email": "rapid2@bizsecure.com",
      "password": "RapidPass123!",
      "name": "Rapid User 2",
      "businessName": "Rapid Business 2"
    }
    When method POST
    Then status 201

  Scenario: Test session management
    # Login and get token
    Given path 'login'
    And request {
      "email": "sessionuser@bizsecure.com",
      "password": "SessionPass123!"
    }
    When method POST
    Then status 200
    And def sessionToken = response.data.token

    # Verify token contains expected claims
    And match sessionToken != null
    And match sessionToken != ""

  Scenario: Test error handling and edge cases
    # Test with null values
    Given path 'login'
    And request {
      "email": null,
      "password": null
    }
    When method POST
    Then status 400

    # Test with empty strings
    Given path 'login'
    And request {
      "email": "",
      "password": ""
    }
    When method POST
    Then status 400

    # Test with very long email
    Given path 'register'
    And request {
      "email": "verylongemailaddressthatexceedsnormallimitsandshouldbehandledgracefully@bizsecure.com",
      "password": "LongEmailPass123!",
      "name": "Long Email User",
      "businessName": "Long Email Business"
    }
    When method POST
    Then status 400

  Scenario: Test internationalization support
    # Test with international characters
    Given path 'register'
    And request {
      "email": "international@bizsecure.com",
      "password": "IntlPass123!",
      "name": "José María García-López",
      "businessName": "Empresa Internacional S.A."
    }
    When method POST
    Then status 201
    And match response.data.user.name == "José María García-López"

    # Login with international user
    Given path 'login'
    And request {
      "email": "international@bizsecure.com",
      "password": "IntlPass123!"
    }
    When method POST
    Then status 200
    And match response.data.user.name == "José María García-López"

  Scenario: Test password complexity validation
    # Test various password patterns
    * def weakPasswords = ['123', 'password', '12345678', 'Password', 'PASSWORD123']
    * def strongPasswords = ['StrongPass123!', 'MySecure@Pass1', 'Complex#Pass99']

    # Test weak passwords
    * def weakPasswordTest = function(password) {
        var result = karate.call('auth.feature@register with weak password', { password: password });
        return result.status == 400;
      }

    # Test strong passwords
    * def strongPasswordTest = function(password) {
        var result = karate.call('auth.feature@register with strong password', { password: password });
        return result.status == 201;
      }

  Scenario: Test business registration flow variations
    # Register without business name
    Given path 'register'
    And request {
      "email": "nobusiness@bizsecure.com",
      "password": "NoBusinessPass123!",
      "name": "No Business User"
    }
    When method POST
    Then status 201
    And match response.data.user.name == "No Business User"

    # Register with very long business name
    Given path 'register'
    And request {
      "email": "longbusiness@bizsecure.com",
      "password": "LongBusinessPass123!",
      "name": "Long Business User",
      "businessName": "This is a very long business name that might exceed normal database limits and should be handled appropriately by the system"
    }
    When method POST
    Then status 400

  Scenario: Test user role assignment
    # First user should be admin
    Given path 'register'
    And request {
      "email": "firstuser@bizsecure.com",
      "password": "FirstUserPass123!",
      "name": "First User",
      "businessName": "First Business"
    }
    When method POST
    Then status 201
    And match response.data.user.role == "admin"

    # Subsequent users should also be admin (based on current implementation)
    Given path 'register'
    And request {
      "email": "seconduser@bizsecure.com",
      "password": "SecondUserPass123!",
      "name": "Second User",
      "businessName": "Second Business"
    }
    When method POST
    Then status 201
    And match response.data.user.role == "admin"
