Feature: Business Settings Management

  Background:
    * url baseUrl
    * def loginCredentials = { email: 'test@example.com', password: 'TestPassword123' }
    * def authToken = call read('auth.feature@login') loginCredentials
    * header Authorization = 'Bearer ' + authToken

  Scenario: Get business settings
    Given path 'business', 'settings'
    When method GET
    Then status 200
    And match response.data.id == '#string'
    And match response.data.businessName == '#string'
    And match response.data.address == '#string'
    And match response.data.ownerId == '#string'

  Scenario: Update business settings
    Given path 'business', 'settings'
    And def businessData = { 
      businessName: 'Updated Business Name', 
      address: '456 New Address, City, Country',
      taxId: 'FR987654321',
      phone: '+33 1 98 76 54 32',
      email: 'new@business.com',
      website: 'https://newbusiness.com'
    }
    And request businessData
    When method PATCH
    Then status 200
    And match response.data.businessName == 'Updated Business Name'
    And match response.data.address == '456 New Address, City, Country'
    And match response.data.taxId == 'FR987654321'

  Scenario: Update business settings with invalid data
    Given path 'business', 'settings'
    And def businessData = { 
      businessName: '', 
      address: 'Short'
    }
    And request businessData
    When method PATCH
    Then status 400
    And match response.message contains 'required'
