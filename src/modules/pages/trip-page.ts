/**
 * What the shared trip page adds: the trackers assigned to run the trip, and
 * the way to assign one.
 *
 * Rules rather than expanded days: this is the standing arrangement, and which
 * particular dates it covers is the calendar's question. The section renders
 * even with nothing in it, because "nothing is assigned to this trip" is the
 * answer somebody opened the page for.
 */

import type { TripLocation } from 'gtfs-zone-web-common/gtfs/tree-location';
import type { TreeSection } from 'gtfs-zone-web-common/gtfs/tree-page';
import { entityRow, entityRowList } from 'gtfs-zone-web-common/gtfs/entity-row';
import type { RenderContext } from '../render-context';
import {
  actionButton,
  describeRecurrence,
  formatWindow,
} from '../managed-render';
import { t } from '../../i18n/messages';

export function tripSections(
  ctx: RenderContext,
  loc: TripLocation
): TreeSection[] {
  const tripId = loc.trip_id;
  if (!tripId) {
    return [];
  }
  const title = t('trip.assignments');
  const session = ctx.session;
  if (!session.rules) {
    return [
      {
        title,
        body: `<p class="text-xs opacity-60">${t('common.loading')}</p>`,
      },
    ];
  }

  const rows = session.rulesForTrip(tripId).map((rule) => {
    const tracker = session.trackers.get(rule.tracker_id);
    return entityRow(ctx, {
      ...(tracker
        ? { state: { type: 'tracker' as const, tracker_id: tracker.id } }
        : {}),
      label: tracker ? tracker.nickname : rule.tracker_id,
      sublabel: `${describeRecurrence(rule)} - ${formatWindow(rule.start_time, rule.end_time)}`,
      actionsHtml: `${actionButton('assign:edit', String(rule.id), t('common.edit'))}
        ${actionButton('assign:delete', String(rule.id), t('common.delete'), 'btn-outline btn-error')}`,
    });
  });

  return [
    {
      title,
      body: `${entityRowList(rows, t('trip.noAssignments'))}
        <div class="mt-2">${actionButton('assign:new-for-trip', tripId, t('trip.assign'))}</div>`,
    },
  ];
}
