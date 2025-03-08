import { Page, Locator, expect } from '@playwright/test';

export class EnterpriseUsersPage {
  readonly page: Page;
  readonly pageTitle: Locator;
  readonly usersList: Locator;
  readonly addUserButton: Locator;
  readonly userForm: {
    nameInput: Locator;
    emailInput: Locator;
    passwordInput: Locator;
    roleSelect: Locator;
    adminRoleOption: Locator;
    userRoleOption: Locator;
    submitButton: Locator;
    cancelButton: Locator;
  };

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.locator('h1:has-text("Enterprise Users")');
    this.usersList = page.locator('table tbody tr');
    this.addUserButton = page.getByRole('button', { name: 'Add User' });
    
    // Form elements for adding/editing users
    this.userForm = {
      nameInput: page.locator('input[name="name"]'),
      emailInput: page.locator('input[name="email"]'),
      passwordInput: page.locator('input[name="password"]'),
      roleSelect: page.locator('select[name="role"], [aria-label="Role"]').first(),
      adminRoleOption: page.getByText('Admin').first(),
      userRoleOption: page.getByText('User').first(),
      submitButton: page.getByRole('button', { name: 'Create User' }),
      cancelButton: page.getByRole('button', { name: 'Cancel' })
    };
  }

  async goto() {
    // Navigate to the enterprise users page - this typically requires going through Settings or Admin
    await this.page.goto('/admin/users');
    await expect(this.pageTitle).toBeVisible();
  }

  async getUserCount() {
    return this.usersList.count();
  }

  async createUser(userData: {
    name: string;
    email: string;
    password: string;
    isAdmin: boolean;
  }) {
    // Click add user button
    await this.addUserButton.click();
    
    // Wait for form to appear
    await expect(this.userForm.nameInput).toBeVisible();
    
    // Fill form
    await this.userForm.nameInput.fill(userData.name);
    await this.userForm.emailInput.fill(userData.email);
    await this.userForm.passwordInput.fill(userData.password);
    
    // Select role
    await this.userForm.roleSelect.click();
    if (userData.isAdmin) {
      await this.userForm.adminRoleOption.click();
    } else {
      await this.userForm.userRoleOption.click();
    }
    
    // Submit form
    await this.userForm.submitButton.click();
    
    // Wait for confirmation toast and user to appear in list
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
    await this.page.waitForSelector(`tr:has-text("${userData.email}")`, { state: 'visible' });
  }

  async deleteUser(email: string) {
    // Find the row with the user
    const userRow = this.page.locator(`tr:has-text("${email}")`);
    await expect(userRow).toBeVisible();
    
    // Click the delete button in that row
    await userRow.locator('button:has([data-testid="trash-icon"])').click();
    
    // Confirm deletion in the modal
    await this.page.getByRole('button', { name: 'Delete' }).click();
    
    // Wait for confirmation and the user to disappear
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
    await expect(userRow).not.toBeVisible();
  }

  async editUser(email: string, newData: {
    name?: string;
    email?: string;
    role?: 'admin' | 'user';
  }) {
    // Find the row with the user
    const userRow = this.page.locator(`tr:has-text("${email}")`);
    await expect(userRow).toBeVisible();
    
    // Click the edit button in that row
    await userRow.locator('button:has([data-testid="edit-icon"])').click();
    
    // Wait for form to appear
    await expect(this.userForm.nameInput).toBeVisible();
    
    // Update fields if provided
    if (newData.name) {
      await this.userForm.nameInput.fill(newData.name);
    }
    
    if (newData.email) {
      await this.userForm.emailInput.fill(newData.email);
    }
    
    if (newData.role) {
      await this.userForm.roleSelect.click();
      if (newData.role === 'admin') {
        await this.userForm.adminRoleOption.click();
      } else {
        await this.userForm.userRoleOption.click();
      }
    }
    
    // Submit form
    await this.page.getByRole('button', { name: 'Save' }).click();
    
    // Wait for confirmation toast
    await this.page.waitForSelector('.toast-success', { state: 'visible' });
  }
} 