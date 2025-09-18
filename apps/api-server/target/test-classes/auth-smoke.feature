Feature: Authentication Smoke Tests
  Background:
    * url baseUrl + '/api/auth'
    * configure headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' }

  @smoke
  Scenario: Health check endpoint
    Given path 'health'
    When method GET
    Then status 200
    And match response.success == true
    And match response.message == 'Auth service is healthy'
    And match response.data == '#notpresent'

  @smoke
  Scenario: Register new user successfully
    * def testUser = generateTestUser()
    Given path 'register'
    And request testUser
    When method POST
    Then status 201
    And match response.success == true
    And match response.message == 'Registration successful'
    And match response.data.user.email == testUser.email
    And match response.data.user.name == testUser.name
    And match response.data.user.role == 'admin'
    And match response.data.token != null

  @smoke
  Scenario: Login with valid credentials
    * def testUser = generateTestUser()
    # First register the user
    Given path 'register'
    And request testUser
    When method POST
    Then status 201
    
            # Then login with the same credentials
            Given path 'login'
            * def loginRequest = { email: '#(testUser.email)', password: '#(testUser.password)' }
            * print 'Login request:', loginRequest
            And request loginRequest
    When method POST
    Then status 200
    And match response.success == true
    And match response.message == 'Login successful'
    And match response.data.user.email == testUser.email
    And match response.data.user.name == testUser.name
    And match response.data.user.role == 'admin'
    And match response.data.token != null

  @smoke
  Scenario: Login with seeded admin user
            * def adminUser = seededUsers.admin
            * print 'Admin user:', adminUser
            Given path 'login'
            * def loginRequest = { email: '#(adminUser.email)', password: '#(adminUser.password)' }
            * print 'Login request:', loginRequest
            And request loginRequest
    When method POST
    Then status 200
    And match response.success == true
    And match response.data.user.email == adminUser.email
            And match response.data.user.role == 'admin'
    And match response.data.token != null

  @smoke
  Scenario: Login with seeded regular user
            * def regularUser = seededUsers.user
            Given path 'login'
            * def loginRequest = { email: '#(regularUser.email)', password: '#(regularUser.password)' }
            And request loginRequest
    When method POST
    Then status 200
    And match response.success == true
    And match response.data.user.email == regularUser.email
            And match response.data.user.role == 'user'
    And match response.data.token != null
