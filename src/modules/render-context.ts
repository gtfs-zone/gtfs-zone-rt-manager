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
import { vehicleLocation } from './vehicle-location';

export type RenderContext = SharedRenderContext<PageState, FeedSession>;

/** The live index, over this app's vehicles rather than the bare GTFS-RT ones. */
export type RtIndex = SharedRtIndex<VehiclePosition>;

/**
 * How the shared tree pages link a vehicle (its tracker, or the vehicle page
 * for a fleet) and a trip.
 */
export function rtPageHooks(
  session: FeedSession
): RtPageHooks<PageState, VehiclePosition> {
  return {
    vehicleLink: (v) => vehicleLocation(session.vehicles.values(), v),
    tripLink: (loc) => loc,
  };
}
