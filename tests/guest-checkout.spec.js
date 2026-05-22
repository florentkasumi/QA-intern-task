const { test, expect } = require('@playwright/test');

const productName = 'Variant product';

const guest = {
  firstName: 'QA',
  lastName: 'Tester',
  email: `qa.tester.${Date.now()}@example.com`,
  street: 'Test Street 12',
  zipCode: '10115',
  city: 'Berlin'
};

test('guest user can complete checkout with cash on delivery', async ({ page }) => {
  await page.goto('/');

  const cookieButton = page.getByRole('button', { name: 'Nur technisch notwendige' });
  if (await cookieButton.isVisible().catch(() => false)) {
    await cookieButton.click();
  }

  await expect(page).toHaveURL(/shopware6-demo\.development-s25\.com/);
  await expect(page.getByRole('searchbox')).toBeVisible();

  await page.getByRole('searchbox').fill(productName);
  await page.getByRole('searchbox').press('Enter');

  await expect(page).toHaveURL(/\/search\?search=/);
  await expect(page.getByRole('link', { name: productName })).toBeVisible();

  await page.getByRole('link', { name: productName }).click();

  await expect(page).toHaveURL(/\/detail\//);
  await expect(page.getByRole('heading', { name: productName })).toBeVisible();
  await expect(page.getByText(/10[,.]00\s*€|€\s*10[,.]00/)).toBeVisible();

  await page.getByRole('button', { name: /In den Warenkorb|Add to cart/i }).click();

  await expect(page.getByText(productName)).toBeVisible();
  await expect(page.getByText(/10[,.]00\s*€|€\s*10[,.]00/)).toBeVisible();

  const checkoutButton = page.locator(
    'a:has-text("Zur Kasse"), button:has-text("Zur Kasse"), a:has-text("Checkout"), button:has-text("Checkout")'
  ).first();
  await expect(checkoutButton).toBeVisible();
  await checkoutButton.click();

  await page.waitForURL(/\/checkout\/(register|confirm)/, { timeout: 15000 });

  if (page.url().includes('/checkout/register')) {
    await page.locator('select[name*="salutationId"]').selectOption({ index: 1 });
    await page.locator('input[name*="firstName"]').fill(guest.firstName);
    await page.locator('input[name*="lastName"]').fill(guest.lastName);
    await page.locator('input[type="email"]').fill(guest.email);
    await page.locator('input[name*="street"]').fill(guest.street);
    await page.locator('input[name*="zipcode"]').fill(guest.zipCode);
    await page.locator('input[name*="city"]').fill(guest.city);
    await page.locator('select[name*="countryId"]').selectOption({ index: 1 });

    const guestCheckout = page.locator('input[type="radio"][value="0"]');
    if (await guestCheckout.isVisible().catch(() => false)) {
      await guestCheckout.check();
    }

    await page.getByRole('button', { name: /Weiter|Continue/i }).click();
  }

  await expect(page).toHaveURL(/\/checkout\/confirm/);
  await expect(page.getByText(productName)).toBeVisible();

  const cashOnDelivery = page.getByRole('radio', { name: /Cash on delivery|Nachnahme/i })
    .or(page.getByLabel(/Cash on delivery|Nachnahme/i));
  await expect(cashOnDelivery.first()).toBeVisible();
  await cashOnDelivery.first().check();

  const terms = page.getByRole('checkbox', {
    name: /terms|Bedingungen|AGB|Ich akzeptiere|I agree/i
  }).first();
  if (await terms.isVisible().catch(() => false) && !(await terms.isChecked().catch(() => false))) {
    await terms.check();
  }

  await page.getByRole('button', {
    name: /Zahlungspflichtig bestellen|Submit order|Buy now|Confirm order|Bestellung abschließen|Jetzt kaufen/i
  }).click();

  await expect(page).toHaveURL(/\/checkout\/finish/);
  await expect(page.getByText(/Vielen Dank|Thank you/i)).toBeVisible();
  await expect(page.getByText(/Bestellnummer|Order number/i)).toBeVisible();
});
