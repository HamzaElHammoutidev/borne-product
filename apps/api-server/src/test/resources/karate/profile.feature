Feature: User Profile Management

  Background:
    * url baseUrl
    * def loginCredentials = { email: 'test@example.com', password: 'TestPassword123' }
    * def authToken = call read('auth.feature@login') loginCredentials
    * header Authorization = 'Bearer ' + authToken

  Scenario: Get user profile
    Given path 'users', 'profile'
    When method GET
    Then status 200
    And match response.data.id == '#string'
    And match response.data.email == '#string'
    And match response.data.name == '#string'
    And match response.data.role == '#string'

  Scenario: Update user profile
    Given path 'users', 'profile'
    And def updateData = { name: 'Updated Name', email: 'updated@example.com' }
    And request updateData
    When method PATCH
    Then status 200
    And match response.data.name == 'Updated Name'
    And match response.data.email == 'updated@example.com'

  Scenario: Change password
    Given path 'users', 'change-password'
    And def passwordData = { currentPassword: 'TestPassword123', newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' }
    And request passwordData
    When method PATCH
    Then status 200
    And match response.message == 'Password changed successfully'

  Scenario: Change password with mismatched confirmation
    Given path 'users', 'change-password'
    And def passwordData = { currentPassword: 'TestPassword123', newPassword: 'NewPassword123', confirmPassword: 'DifferentPassword123' }
    And request passwordData
    When method PATCH
    Then status 400
    And match response.message contains 'do not match'

  Scenario: Change password with incorrect current password
    Given path 'users', 'change-password'
    And def passwordData = { currentPassword: 'WrongPassword', newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' }
    And request passwordData
    When method PATCH
    Then status 400
    And match response.message contains 'incorrect'
