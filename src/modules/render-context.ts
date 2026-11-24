/**
 * gtfs-zone-web-common's generic render types, bound to this app's own shapes: the
 * page-state union, the session class, and the vehicle that carries a tracker
 * id.
 *
 * Aliased in one place so every page keeps writing `RenderContext`
 * unparameterized, and so `ctx.session` stays the full session — the trackers,
 * rules and members the managed pages read — rather than the four-member view
 * the shared renderers are written against.
 */

import type { RenderContext as SharedRenderContext } from 'gtfs-zone-web-common/gtfs/entity-render';
import type { RtIndex as SharedRtIndex } from 'gtfs-zone-web-common/gtfs/rt-index';
import type { RtPageHooks } from 'gtfs-zone-web-common/gtfs/rt-page';
import type { PageState } from '../types/page-state';
import type { VehiclePosition } from '../map-controller';
import type { FeedSession } from './feed-session';

export type RenderContext = SharedRenderContext<PageState, FeedSession>;

/** The live index, over this app's vehicles rather than the bare GTFS-RT ones. */
export type RtIndex = SharedRtIndex<VehiclePosition>;

/** How the shared route and stop pages link a vehicle (its tracker) and a trip. */
export const RT_PAGE_HOOKS: RtPageHooks<PageState, VehiclePosition> = {
  vehicleLink: (v) => ({ type: 'tracker', tracker_id: v.trackerId }),
  tripLink: (loc) =>
    loc.trip_id
      ? { type: 'trip', trip_id: loc.trip_id, route_id: loc.route_id }
      : undefined,
};
