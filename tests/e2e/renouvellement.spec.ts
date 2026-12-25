import { expect, test, type Locator, type Page } from '@playwright/test';

// Dossier fictif : cinq emprunts, dont un (« Poussière de rêve ») toujours refusé.
const TOTAL = 5;

const cards = (page: Page): Locator =>
  page
    .getByRole('main')
    .getByRole('listitem')
    .filter({ has: page.getByRole('checkbox') });
const card = (page: Page, index: number): Locator => cards(page).nth(index);
const box = (page: Page, index: number): Locator => card(page, index).getByRole('checkbox');
const renewCard = (page: Page): Locator =>
  page.getByRole('button', { name: 'Renouveler', exact: true });
const renewSelection = (page: Page): Locator =>
  page.getByRole('button', { name: /^Renouveler \d+ documents?$/ });
const renewed = (page: Page): Locator => cards(page).getByText(/^Renouvelé jusqu’au /);

/** Demandes de renouvellement envoyées au serveur (Server Actions). */
function countActions(page: Page): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.headers()['next-action']) count++;
  });
  return () => count;
}

/** L'élément est entièrement à l'écran, et rien ne le couvre en son centre. */
async function expectReachable(locator: Locator): Promise<void> {
  await expect(locator).toBeInViewport({ ratio: 0.99 });
  const uncovered = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  expect(uncovered).toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/compte/connexion');
  await page.getByRole('button', { name: /démonstration/i }).click();
  await page.waitForURL(/\/compte$/);
  await page.goto('/compte/emprunts');
  await expect(renewCard(page)).toHaveCount(TOTAL);
  // La liste n'est interactive qu'une fois hydratée : une case cochée avant serait perdue.
  await expect(async () => {
    await box(page, 0).check();
    await expect(renewSelection(page)).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.getByRole('button', { name: 'Annuler la sélection' }).click();
  await expect(renewCard(page)).toHaveCount(TOTAL);
  // Laisse passer la garde contre le double appui (600 ms).
  await page.waitForTimeout(700);
});

test('la barre reste à l’écran, du début à la fin de la liste', async ({ page }) => {
  await box(page, 0).check();
  await expect(renewSelection(page)).toHaveText('Renouveler 1 document');
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await expectReachable(renewSelection(page));
  for (let i = 0; i < TOTAL; i++) {
    await card(page, i).evaluate((el) => {
      el.scrollIntoView({ block: 'center' });
    });
    await expectReachable(renewSelection(page));
  }
  await page.getByRole('checkbox', { name: 'Tout sélectionner' }).check();
  await expect(renewSelection(page)).toHaveText('Renouveler 5 documents');
  // Tout en bas, la barre ne cache pas le pied de page.
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await expectReachable(renewSelection(page));
  await expectReachable(page.getByRole('link', { name: 'Confidentialité' }));
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('renouvelle tous les documents cochés, et eux seuls', async ({ page }) => {
  const actions = countActions(page);
  await box(page, 0).check();
  await expect(renewCard(page)).toHaveCount(0);
  await card(page, 1).getByRole('button', { name: 'Ajouter à la sélection' }).click();
  await expect(box(page, 1)).toBeChecked();
  expect(actions()).toBe(0);

  await renewSelection(page).click();
  await expect(page.getByRole('alert').getByText('2 documents renouvelés')).toBeVisible();
  await expect(renewed(page)).toHaveCount(2);
  await expect(renewSelection(page)).toHaveCount(0);
  await expect(renewCard(page)).toHaveCount(TOTAL);
  expect(actions()).toBe(1);
});

test('tout sélectionner : le document réservé par un autre usager est refusé', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Tout sélectionner' }).check();
  await renewSelection(page).click();
  await expect(renewed(page)).toHaveCount(TOTAL - 1);
  await expect(cards(page).getByText(/^Non renouvelé/)).toHaveCount(1);
});

test('sans sélection, le bouton d’une carte renouvelle ce seul document', async ({ page }) => {
  // Repéré par son titre : une fois renouvelé, le document change de place (tri par date).
  const title = await card(page, 1).getByRole('heading').innerText();
  await card(page, 1).getByRole('button', { name: 'Renouveler', exact: true }).click();
  await expect(cards(page).filter({ hasText: title })).toContainText('Renouvelé jusqu’au');
  await expect(renewed(page)).toHaveCount(1);
});

test('un double appui sur « Retirer » ne renouvelle rien', async ({ page, hasTouch }) => {
  const actions = countActions(page);
  await box(page, 0).check();
  const remove = card(page, 0).getByRole('button', { name: 'Retirer de la sélection' });
  await remove.scrollIntoViewIfNeeded();
  const area = await remove.boundingBox();
  if (!area) throw new Error('bouton absent');
  const [x, y] = [area.x + area.width / 2, area.y + area.height / 2];
  if (hasTouch) {
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.dblclick(x, y);
  }
  await expect(renewCard(page)).toHaveCount(TOTAL);
  await page.waitForTimeout(1000);
  expect(actions()).toBe(0);
});

test('réseau coupé : le message s’affiche et la sélection est vidée', async ({ page }) => {
  await box(page, 0).check();
  await page.route('**/compte/emprunts', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  );
  await renewSelection(page).click();
  await expect(page.getByText('La demande n’a pas abouti.', { exact: false })).toBeVisible();
  await expect(box(page, 0)).not.toBeChecked();
  await expect(renewCard(page)).toHaveCount(TOTAL);
});

test('au clavier, le contrôle actif n’est jamais caché par la barre', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'clavier : ordinateur seulement');
  await box(page, 0).check();
  await box(page, 0).focus();
  const reached = new Set<number>();
  for (let i = 0; i < 40 && reached.size < TOTAL; i++) {
    await page.keyboard.press('Tab');
    const active = page.locator(':focus');
    if ((await active.count()) === 0) continue;
    for (let c = 0; c < TOTAL; c++) {
      if (await card(page, c).evaluate((el) => el.contains(document.activeElement))) {
        await expectReachable(active);
        reached.add(c);
      }
    }
  }
  expect(reached.size).toBe(TOTAL);
});
