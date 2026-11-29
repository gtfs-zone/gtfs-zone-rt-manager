/**
 * What the shared vehicle page adds for one live vehicle of a tracker that
 * carries several: the tracker it reports under.
 *
 * A tracker with one vehicle never links here (see `vehicle-location.ts`);
 * this is for a producer posting a fleet under one credential, where the
 * tracker page is the fleet and this is one train or bus in it. Everything
 * editable stays on the tracker.
 */

import type { TreeSection } from 'gtfs-zone-web-common/gtfs/tree-page';
import { entityLink } from 'gtfs-zone-web-common/gtfs/entity-render';
import type { VehiclePosition } from '../../map-controller';
import type { RenderContext } from '../render-context';
import { livenessBadge, trackerLiveness } from '../managed-render';
import { t } from '../../i18n/messages';

export function vehicleSections(
  ctx: RenderContext,
  vehicle: VehiclePosition
): TreeSection[] {
  const tracker = ctx.session.trackers.get(vehicle.trackerId);
  if (!tracker) {
    return [];
  }
  const link = entityLink(
    ctx,
    { type: 'tracker', tracker_id: tracker.id },
    tracker.nickname
  );
  return [
    {
      body: `<p class="text-xs flex items-center gap-2">
        <span>${t('page.on', { tracker: link })}</span>
        ${livenessBadge(trackerLiveness(ctx.session, tracker.id))}
      </p>`,
    },
  ];
}
