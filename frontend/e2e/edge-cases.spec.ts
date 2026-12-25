import { test, expect } from './helpers/base-test';

test.describe('Error & Edge Cases', () => {
  test('displays validation errors on empty form submission', async ({ page }) => {
    await page.goto('/create');

    // Clear any default values if necessary
    await page.getByTestId('poll-title-input').fill('');

    // Attempt to submit
    const submitBtn = page.getByTestId('create-submit-btn');
    await expect(submitBtn).toBeDisabled();

    // It should not allow submission without title
  });

  test('displays privacy protection for non-existent poll or missing key', async ({ page }) => {
    await page.goto('/poll/invalid-poll-id-123');
    await expect(page.getByText(/Can't unlock this poll/i)).toBeVisible();
    await expect(page.getByText(/missing its decryption key/i)).toBeVisible();
  });

  test('displays privacy protection for non-existent poll results or missing key', async ({ page }) => {
    await page.goto('/poll/invalid-poll-id-123/results');
    await expect(page.getByText(/Can't unlock these results/i)).toBeVisible();
  });

  test('prevents voting without name', async ({ page }) => {
    await page.goto('/');

    // Navigate to create and create one quickly
    await page.locator('header').getByTestId('create-poll-btn').click();
    await page.getByTestId('organizer-name-input').fill('Test Organizer');
    const pollTitle = `Edge Case Poll ${Date.now()}`;
    await page.getByTestId('poll-title-input').fill(pollTitle);
    await page.getByTestId('add-slot-btn').click();
    const createBtn = page.getByTestId('create-submit-btn');
    await expect(createBtn).toBeEnabled();
    await createBtn.click();

    await page.waitForURL(/\/poll\/[^/]+(\?.*)?#key=.+/);

    // Ensure we are on the vote page
    const submitBtn = page.getByTestId('vote-submit-btn');
    await expect(submitBtn).toBeVisible();

    // Ensure name is required - button should be disabled if name is empty
    await page.getByTestId('participant-name-input').fill('');
    await expect(submitBtn).toBeDisabled();
    
    // It should not be possible to click successfully
    await expect(page.locator('h2', { hasText: 'Vote Recorded!' })).not.toBeVisible();
    
    // Fill the name and it should work
    await page.getByTestId('participant-name-input').fill('Alice');
    await submitBtn.click();
    await page.waitForURL(/\/poll\/[^/]+\/results(\?.*)?#key=.+/);
  });

  test('displays connection/network error when attempting operation while offline', async ({ page }) => {
    await page.goto('/');

    // 1. Create a poll first
    await page.locator('header').getByTestId('create-poll-btn').click();
    await page.getByTestId('organizer-name-input').fill('Test Resiliency');
    const pollTitle = `Offline Test Poll ${Date.now()}`;
    await page.getByTestId('poll-title-input').fill(pollTitle);
    await page.getByTestId('add-slot-btn').click();
    
    const createBtn = page.getByTestId('create-submit-btn');
    await createBtn.click();
    await page.waitForURL(/\/poll\/[^/]+(\?.*)?#key=.+/);

    // Ensure the lazy-loaded vote page chunk has fully rendered before going
    // offline — route code-splitting means a navigation can't fetch its chunk
    // once the network is cut. (This test exercises offline *submit*, not load.)
    await expect(page.getByTestId('participant-name-input')).toBeVisible({ timeout: 30000 });

    // 2. Turn network offline
    await page.context().setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);

    // 3. Try to submit a vote while offline
    await page.getByTestId('participant-name-input').fill('Bob Offline');
    const submitBtn = page.getByTestId('vote-submit-btn');
    await submitBtn.click();

    // 4. Verify that the UI displays a clean error banner/message
    const errorMsg = page.getByTestId('error-message');
    await expect(errorMsg).toBeVisible();

    // 5. Restore connection
    await page.context().setOffline(false);
  });
});
