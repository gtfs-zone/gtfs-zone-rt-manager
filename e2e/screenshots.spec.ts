/**
 * Feed page stills, one test per shot, as Argos screenshots named
 * <project>/<slug>. The API answers from fixtures.ts; feed and basemap
 * come from web-common's pinned fixtures.
 */

import { test } from '@playwright/test';
import { screenshot } from 'gtfs-zone-web-common/testing/helpers.js';
import { openFeed, openTracker } from './manager';

test.describe('desktop', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    await openFeed(page, testInfo);
  });

  test('01 feed', async ({ page }) => {
    await screenshot(page, '01-feed');
  });

  test('02 tracker', async ({ page }) => {
    await openTracker(page, 'Bus 1907');
    await screenshot(page, '02-tracker');
  });
});
