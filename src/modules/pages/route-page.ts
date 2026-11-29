/**
 * The route page: `gtfs-zone-web-common`'s route page, linking vehicles to
 * their trackers, with each trip's assigned tracker on its Trips row and the
 * route's service calendar.
 */

import type { PageState } from '../../types/page-state';
import { routePage } from 'gtfs-zone-web-common/gtfs/route-page';
import type { TreePage } from 'gtfs-zone-web-common/gtfs/tree-page';
import { escHtml } from 'gtfs-zone-web-common/gtfs/entity-render';
import type { RenderContext, RtIndex } from '../render-context';
import { rtPageHooks } from '../render-context';
import { servicesSections } from './services-section';
import { t } from '../../i18n/messages';

/**
 * Which tracker each trip is assigned to, by trip id, or null while the rules
 * are loading. Built once per render: `rulesForTrip` walks every rule in the
 * feed, and a busy route lists hundreds of trips.
 */
function assignedTrackers(ctx: RenderContext): Map<string, string> | null {
  const session = ctx.session;
  if (!session.rules) {
    return null;
  }
  const byTrip = new Map<string, string>();
  for (const rule of session.rules.values()) {
    const tracker = session.trackers.get(rule.tracker_id);
    if (!tracker || byTrip.has(rule.trip_id)) {
      continue;
    }
    byTrip.set(rule.trip_id, tracker.nickname);
  }
  return byTrip;
}

const UNASSIGNED_BADGE = `<span class="badge badge-ghost badge-xs opacity-60">${t('page.unassigned')}</span>`;

export function renderRoutePage(
  ctx: RenderContext,
  rt: RtIndex,
  state: Extract<PageState, { type: 'route' }>
): TreePage {
  const assigned = assignedTrackers(ctx);
  return routePage(ctx, rt, state.route_id, {
    ...rtPageHooks(ctx.session),
    agencyLink: (agency_id) => ({ type: 'agency' as const, agency_id }),
    tripBadge: (tripId) => {
      if (!assigned) {
        return '';
      }
      const tracker = assigned.get(tripId);
      return tracker
        ? `<span class="badge badge-ghost badge-xs">${escHtml(tracker)}</span>`
        : UNASSIGNED_BADGE;
    },
    extraSections: (route) =>
      servicesSections(
        ctx,
        ctx.session.scheduledFeed?.tripsByRoute.get(route.id) ?? []
      ),
  });
}
