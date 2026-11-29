/**
 * The stop page: `gtfs-zone-web-common`'s stop and station page, linking
 * vehicles to their trackers and departures to their trip pages, plus the
 * service calendar of the trips calling here.
 */

import type { Trip } from 'gtfs-zone-web-common/gtfs/scheduled';
import type { PageState } from '../../types/page-state';
import { stopPage } from 'gtfs-zone-web-common/gtfs/stop-page';
import type { TreePage } from 'gtfs-zone-web-common/gtfs/tree-page';
import type { RenderContext, RtIndex } from '../render-context';
import { rtPageHooks } from '../render-context';
import { servicesSections } from './services-section';

/**
 * Over every trip that stops here rather than over the departures board: the
 * board is one day's worth, and this is the question of which days there is a
 * service at all. A station aggregates over its platforms.
 */
function tripsCalling(ctx: RenderContext, stopIds: string[]): Trip[] {
  const feed = ctx.session.scheduledFeed;
  const trips: Trip[] = [];
  for (const stopId of stopIds) {
    for (const tripId of feed?.stopTrips.get(stopId) ?? []) {
      const trip = feed?.trips.get(tripId);
      if (trip) {
        trips.push(trip);
      }
    }
  }
  return trips;
}

export function renderStopPage(
  ctx: RenderContext,
  rt: RtIndex,
  state: Extract<PageState, { type: 'stop' }>
): TreePage {
  return stopPage(ctx, rt, state.stop_id, {
    ...rtPageHooks(ctx.session),
    extraSections: (_stop, stopIds) =>
      servicesSections(ctx, tripsCalling(ctx, stopIds)),
  });
}
