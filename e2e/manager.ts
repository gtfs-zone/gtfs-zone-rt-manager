/**
 * Steps for the screenshot specs, on top of the shared helpers in
 * gtfs-zone-web-common/testing: `/api` answered from `fixtures.ts` by
 * `page.route`, and waits for the feed, its schedule and the map.
 */

import { expect, type Page, type Route, type TestInfo } from '@playwright/test';
import {
  FEEDS,
  fixturePath,
  preparePage,
  waitForMapIdle,
} from 'gtfs-zone-web-common/testing/helpers.js';
import { CONFIG } from '../src/config';
import {
  ALERTS,
  assignmentsBetween,
  FEED,
  ME,
  MEMBERS,
  POSITIONS,
  RULES,
  TRACKER_DETAILS,
  TRACKERS,
  UPLOADS,
} from './fixtures';

const MAP_PATH = 'rtManager.mapCtrl.map';

/** Downtown Boston, with every fixture tracker in view beside the panel. */
const DOWNTOWN = { center: [-71.07, 42.35], zoom: 13 };

/** Wait for the map to come to rest, then a pause for CSS transitions. */
export async function settle(page: Page, extraMs = 800): Promise<void> {
  await waitForMapIdle(page, MAP_PATH);
  await page.waitForTimeout(extraMs);
}

/** JSON for each GET path under `/api`, by path with the query left off. */
function jsonFor(path: string, query: URLSearchParams): unknown {
  const feed = `/feeds/${FEED.id}`;
  switch (path) {
    case '/me':
      return ME;
    case '/feeds':
      return [FEED];
    case feed:
      return FEED;
    case `${feed}/uploads`:
      return UPLOADS;
    case `${feed}/trackers`:
      return TRACKERS;
    case `${feed}/tracker-positions`:
      return POSITIONS;
    case `${feed}/alerts`:
      return ALERTS;
    case `${feed}/members`:
      return MEMBERS;
    case `${feed}/rules`:
      return RULES;
    case `${feed}/assignments`:
      return assignmentsBetween(query.get('from')!, query.get('to')!);
    default:
      return path.startsWith('/trackers/')
        ? TRACKER_DETAILS.find((t) => path === `/trackers/${t.id}`)
        : undefined;
  }
}

/**
 * Answer every `/api` request from the fixtures. A write, or a GET with no
 * fixture, throws so the spec fails instead of shooting an error state.
 */
async function mockApi(route: Route): Promise<void> {
  const request = route.request();
  const url = new URL(request.url());
  const path = url.pathname.slice(CONFIG.API_BASE.length);
  if (request.method() !== 'GET') {
    throw new Error(`[e2e] unexpected ${request.method()} ${url.pathname}`);
  }
  if (path === `/feeds/${FEED.id}/schedule.zip`) {
    await route.fulfill({ status: 200, path: fixturePath(FEEDS.mbtaDemo) });
    return;
  }
  // An open stream with no events; `retry` keeps the browser from
  // reconnecting while the test runs.
  if (path === `/feeds/${FEED.id}/events`) {
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: 'retry: 3600000\n\n',
    });
    return;
  }
  const body = jsonFor(path, url.searchParams);
  if (body === undefined) {
    throw new Error(`[e2e] no fixture for GET ${url.pathname}${url.search}`);
  }
  await route.fulfill({ status: 200, json: body });
}

/**
 * Open the app signed in as `ME` on the fixture feed, with the schedule
 * parsed, the trackers on the map and the feed page in the panel.
 */
export async function openFeed(page: Page, testInfo: TestInfo): Promise<void> {
  await preparePage(page, testInfo);
  await page.route(`**${CONFIG.API_BASE}/**`, mockApi);
  await page.goto('/');
  await expect(page.locator('#feed-switcher-label')).toHaveText(FEED.feed_name);
  await expect(page.locator('#calendar-count')).toBeVisible({
    timeout: 30_000,
  });
  // The schedule row reads "Downloading" until the zip is parsed, and the
  // indexing bar over the navbar slides up out of view once it is.
  await expect(page.locator('#panel-content')).not.toContainText(
    'Downloading the schedule',
    { timeout: 60_000 }
  );
  await expect(page.locator('#global-loading-indicator')).toHaveClass(
    /-translate-y-full/,
    { timeout: 60_000 }
  );
  // The schedule load fits the whole network; the card shows the trackers.
  await page.evaluate(
    ({ path, view }) => {
      let map: unknown = window;
      for (const key of path.split('.')) {
        map = (map as Record<string, unknown>)[key];
      }
      (map as { jumpTo: (view: unknown) => void }).jumpTo(view);
    },
    { path: MAP_PATH, view: DOWNTOWN }
  );
  await settle(page);
}

/** Open a tracker's page from the feed page's list, by nickname. */
export async function openTracker(page: Page, nickname: string): Promise<void> {
  const tracker = TRACKERS.find((t) => t.nickname === nickname)!;
  await page.locator(`#panel-content a[href$="tracker=${tracker.id}"]`).click();
  await expect(page).toHaveURL(
    new RegExp(`type=tracker&tracker=${tracker.id}`)
  );
  await settle(page);
}
