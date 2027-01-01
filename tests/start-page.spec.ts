import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// Serves links.js with one piece of text changed, to imitate an editing mistake
async function breakLinks(page: Page, from: string, to: string) {
  const original = readFileSync('links.js', 'utf8');
  const broken = original.replace(from, to);
  expect(broken, `"${from}" is no longer in links.js`).not.toBe(original);
  await page.route('**/links.js', route => route.fulfill({ contentType: 'text/javascript', body: broken }));
}

test('a bottom menu closes when you Tab past it', async ({ page }) => {
  await page.goto('/');
  const music = page.getByRole('button', { name: 'Music' });
  const firstLink = page.getByRole('link', { name: 'Hal Leonard Music' });
  const lastLink = page.getByRole('link', { name: 'Improvise for Real' });

  await music.press('Enter');
  await page.keyboard.press('Tab');
  await expect(firstLink).toBeFocused();

  await lastLink.focus();
  await expect(lastLink).toBeVisible();
  await page.keyboard.press('Tab');

  await expect(page.getByRole('button', { name: 'Hunting' })).toBeFocused();
  await expect(lastLink).toBeHidden();
  await expect(music).toHaveAttribute('aria-expanded', 'false');
});

test('Escape closes a bottom menu and returns to its button', async ({ page }) => {
  await page.goto('/');
  const music = page.getByRole('button', { name: 'Music' });
  const firstLink = page.getByRole('link', { name: 'Hal Leonard Music' });

  await music.press('Enter');
  await page.keyboard.press('Tab');
  await expect(firstLink).toBeFocused();
  await page.keyboard.press('Escape');

  await expect(firstLink).toBeHidden();
  await expect(music).toBeFocused();
});

test('the links show, with no warning', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Financial' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hunting' })).toBeVisible();
  await expect(page.locator('#problem')).toBeHidden();
});

const mistakes = [
  { what: 'a missing quote', from: 'name: "CIBC"', to: 'name: "CIBC', says: 'typing mistake' },
  { what: 'a misspelled "links"', from: '{ menu: "Hunting", links:', to: '{ menu: "Hunting", link:', says: 'Hunting' },
  { what: 'a misspelled "url"', from: '{ name: "CIBC", url:', to: '{ name: "CIBC", ulr:', says: 'CIBC' },
  { what: 'a misspelled "logos"', from: 'logos: [', to: 'logoz: [', says: 'logos' },
  { what: 'a doubled comma', from: '{ name: "Tangerine"', to: ', { name: "Tangerine"', says: 'Financial' },
];

for (const { what, from, to, says } of mistakes) {
  test(`links.js with ${what} shows the warning`, async ({ page }) => {
    await breakLinks(page, from, to);
    await page.goto('/');
    await expect(page.locator('#problem')).toBeVisible();
    await expect(page.locator('#problem')).toContainText(says);
  });
}
