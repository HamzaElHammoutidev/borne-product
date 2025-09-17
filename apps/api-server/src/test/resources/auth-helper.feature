Feature: Authentication Helper for Test Suite

  Background:
    * def baseUrl = baseUrl + '/api'
    * def authToken = ''

  Scenario: Authenticate with admin user
    Given url baseUrl + '/auth/login'
    And header Content-Type = 'application/json'
    And request
    """
    {
      "email": "admin@bizsecure.com",
      "password": "password"
    }
    """
    When method POST
    Then status 200
    And def authToken = response.data.token
    And def authResponse = { authToken: authToken }
