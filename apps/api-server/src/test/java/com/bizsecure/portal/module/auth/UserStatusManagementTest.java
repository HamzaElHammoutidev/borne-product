package com.bizsecure.portal.module.auth;

import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.module.auth.domain.valueobject.UserStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import static org.junit.jupiter.api.Assertions.*;

import java.util.UUID;

/**
 * Tests for User Status Management (Phase 1)
 * 
 * Tests the user status functionality including:
 * - User status creation and validation
 * - Status transitions (activate, deactivate, lock, unlock)
 * - Login permission based on status
 * - Status value object validation
 */
class UserStatusManagementTest {

    private User testUser;

    @BeforeEach
    void setUp() {
        testUser = new User(
            new Email("test@example.com"),
            new Password("TestPassword123!"),
            "Test User",
            UserRole.USER
        );
    }

    @Test
    void testUserStatusCreation_DefaultStatusIsActive() {
        // Given: A new user is created
        // When: User is created
        // Then: Default status should be ACTIVE
        assertEquals(UserStatus.ACTIVE, testUser.getStatus());
        assertTrue(testUser.canLogin());
    }

    @Test
    void testUserStatusActivate() {
        // Given: A user with INACTIVE status
        testUser.deactivate();
        assertFalse(testUser.canLogin());

        // When: User is activated
        testUser.activate();

        // Then: Status should be ACTIVE and user can login
        assertEquals(UserStatus.ACTIVE, testUser.getStatus());
        assertTrue(testUser.canLogin());
    }

    @Test
    void testUserStatusDeactivate() {
        // Given: An active user
        assertTrue(testUser.canLogin());

        // When: User is deactivated
        testUser.deactivate();

        // Then: Status should be INACTIVE and user cannot login
        assertEquals(UserStatus.INACTIVE, testUser.getStatus());
        assertFalse(testUser.canLogin());
    }

    @Test
    void testUserStatusLock() {
        // Given: An active user
        assertTrue(testUser.canLogin());

        // When: User is locked
        testUser.lock();

        // Then: Status should be LOCKED and user cannot login
        assertEquals(UserStatus.LOCKED, testUser.getStatus());
        assertFalse(testUser.canLogin());
    }

    @Test
    void testUserStatusUnlock() {
        // Given: A locked user
        testUser.lock();
        assertFalse(testUser.canLogin());

        // When: User is unlocked
        testUser.unlock();

        // Then: Status should be ACTIVE and user can login
        assertEquals(UserStatus.ACTIVE, testUser.getStatus());
        assertTrue(testUser.canLogin());
    }

    @Test
    void testUserStatusValueObjectValidation() {
        // Test valid status values
        assertDoesNotThrow(() -> UserStatus.fromValue("active"));
        assertDoesNotThrow(() -> UserStatus.fromValue("inactive"));
        assertDoesNotThrow(() -> UserStatus.fromValue("locked"));

        // Test invalid status values
        assertThrows(IllegalArgumentException.class, () -> UserStatus.fromValue("invalid"));
        assertThrows(IllegalArgumentException.class, () -> UserStatus.fromValue(""));
        assertThrows(IllegalArgumentException.class, () -> UserStatus.fromValue(null));
    }

    @Test
    void testUserStatusValueObjectMethods() {
        UserStatus activeStatus = UserStatus.fromValue("active");
        UserStatus inactiveStatus = UserStatus.fromValue("inactive");
        UserStatus lockedStatus = UserStatus.fromValue("locked");

        // Test status checks
        assertTrue(activeStatus.isActive());
        assertFalse(activeStatus.isInactive());
        assertFalse(activeStatus.isLocked());
        assertTrue(activeStatus.canLogin());

        assertFalse(inactiveStatus.isActive());
        assertTrue(inactiveStatus.isInactive());
        assertFalse(inactiveStatus.isLocked());
        assertFalse(inactiveStatus.canLogin());

        assertFalse(lockedStatus.isActive());
        assertFalse(lockedStatus.isInactive());
        assertTrue(lockedStatus.isLocked());
        assertFalse(lockedStatus.canLogin());
    }

    @Test
    void testUserStatusCaseInsensitive() {
        // Test that status is case insensitive
        UserStatus upperCase = UserStatus.fromValue("ACTIVE");
        UserStatus lowerCase = UserStatus.fromValue("active");
        UserStatus mixedCase = UserStatus.fromValue("AcTiVe");

        assertEquals("active", upperCase.getValue());
        assertEquals("active", lowerCase.getValue());
        assertEquals("active", mixedCase.getValue());
    }

    @Test
    void testUserStatusEquality() {
        UserStatus status1 = UserStatus.fromValue("active");
        UserStatus status2 = UserStatus.fromValue("active");
        UserStatus status3 = UserStatus.fromValue("inactive");

        assertEquals(status1, status2);
        assertNotEquals(status1, status3);
        assertEquals(status1.hashCode(), status2.hashCode());
    }

    @Test
    void testUserStatusToString() {
        UserStatus status = UserStatus.fromValue("active");
        assertEquals("active", status.toString());
    }

    @Test
    void testUserStatusWithBusinessId() {
        // Test user with business ID
        UUID businessId = UUID.randomUUID();
        User userWithBusiness = new User(
            new Email("business@example.com"),
            new Password("TestPassword123!"),
            "Business User",
            UserRole.ADMIN,
            businessId
        );

        assertEquals(UserStatus.ACTIVE, userWithBusiness.getStatus());
        assertTrue(userWithBusiness.canLogin());
        assertEquals(businessId, userWithBusiness.getBusinessId());
    }

    @Test
    void testUserStatusTransitions() {
        // Test multiple status transitions
        assertTrue(testUser.canLogin()); // ACTIVE

        testUser.deactivate();
        assertFalse(testUser.canLogin()); // INACTIVE

        testUser.lock();
        assertFalse(testUser.canLogin()); // LOCKED

        testUser.unlock();
        assertTrue(testUser.canLogin()); // ACTIVE

        testUser.deactivate();
        assertFalse(testUser.canLogin()); // INACTIVE

        testUser.activate();
        assertTrue(testUser.canLogin()); // ACTIVE
    }
}
