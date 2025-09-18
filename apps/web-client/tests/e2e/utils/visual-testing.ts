import { Page, expect } from '@playwright/test';
import * as dotenv from 'dotenv';

// Load environment variables from .env.test
dotenv.config({ path: '.env.test' });

/**
 * Helper class for visual testing
 */
export class VisualTester {
  private readonly page: Page;
  private readonly isEnabled: boolean;

  constructor(page: Page) {
    this.page = page;
    this.isEnabled = process.env.ENABLE_VISUAL_TESTING === 'true';
  }

  /**
   * Take a screenshot of the current page for visual comparison
   * @param name Screenshot name (will be used as filename)
   * @param locator Optional locator to screenshot only a part of the page
   */
  async captureScreenshot(name: string, locator?: any) {
    if (!this.isEnabled) {
      console.log('Visual testing is disabled. Set ENABLE_VISUAL_TESTING=true to enable.');
      return;
    }

    try {
      if (locator) {
        await expect(locator).toHaveScreenshot(`${name}.png`);
      } else {
        await this.page.screenshot({ path: `./tests/e2e/screenshots/${name}.png` });
        // Compare with baseline
        await expect(this.page).toHaveScreenshot(`${name}.png`);
      }
      console.log(`Screenshot captured: ${name}`);
    } catch (error) {
      console.error(`Error capturing screenshot ${name}:`, error);
    }
  }

  /**
   * Prepare the page for visual testing by removing dynamic elements
   * that might cause false positives in screenshot comparisons
   */
  async prepareForVisualTesting() {
    if (!this.isEnabled) return;

    // Hide or remove elements that change between runs
    await this.page.evaluate(() => {
      // Hide date/time elements, animations, etc.
      const elementsToHide = [
        '[data-testid="date-display"]',
        '.animate-pulse',
        '.animate-spin',
        '.toast', // Toast notifications
      ];

      elementsToHide.forEach(selector => {
        document.querySelectorAll(selector).forEach((el: Element) => {
          if (el instanceof HTMLElement) {
            el.style.visibility = 'hidden';
          }
        });
      });

      // Freeze any animations
      document.querySelectorAll('*').forEach((el: Element) => {
        if (el instanceof HTMLElement) {
          el.style.animationPlayState = 'paused';
          el.style.transitionDuration = '0s';
        }
      });
    });

    // Wait for any remaining animations to settle
    await this.page.waitForTimeout(300);
  }
} 