/**
 * The tracker page: what a tracker is called, what provisions it, and where it
 * is reporting from right now.
 *
 * gtfs-zone-rt-manager's own page. gtfs-zone-rt-viewer's vehicle page is the nearest thing, but
 * it describes an entity in somebody else's feed; a tracker is a row this app
 * created, and the half of the page that matters most has nothing to do with
 * GTFS-RT.
 *
 * `device_key` is the Traccar provisioning credential and the whole secret. It
 * is served by `GET /trackers/{id}` alone, it appears on this page and nowhere
 * else in the app, and it sits behind a closed disclosure so that opening a
 * tracker in front of somebody does not hand them the credential. Never put it
 * in the hash, a breadcrumb, a link or a log line. The provisioning dialog is
 * the same rule again: it is opened deliberately, by the surrogate id, and the
 * QR it shows encodes the credential just as plainly as the text does.
 */

import { CONFIG } from '../../config';
import type { Tracker } from '../../types/api';
import type { PageState } from '../../types/page-state';
import type { VehiclePosition } from '../../map-controller';
import type { RenderContext } from '../render-context';
import { entityRow, entityRowList } from 'gtfs-zone-web-common/gtfs/entity-row';
import type {
  TreePage,
  TreeSection,
} from 'gtfs-zone-web-common/gtfs/tree-page';
import {
  actionButton,
  describeRecurrence,
  formatWindow,
  livenessBadge,
  trackerLiveness,
} from '../managed-render';
import {
  VEHICLE_STATUS_LABELS,
  entityLink,
  escHtml,
  formatRelative,
  missing,
  notReported,
  propList,
} from 'gtfs-zone-web-common/gtfs/entity-render';
import { fieldRow, gtfsRtField } from 'gtfs-zone-web-common/gtfs/field';
import { t } from '../../i18n/messages';
import { vehicleProps } from 'gtfs-zone-web-common/gtfs/vehicle-props';
import { hasPosition } from 'gtfs-zone-web-common/gtfs/rt-types';

/**
 * The credential, behind a disclosure.
 *
 * `<details>` rather than a button because the panel re-renders on every
 * session event and `PanelRenderer` restores open disclosures by key — a
 * hand-rolled toggle would snap shut on the next tracker update. The key is
 * per-tracker, so opening one does not open the next one you navigate to.
 */
function renderDeviceKey(ctx: RenderContext, tracker: Tracker): string {
  const detail = ctx.session.trackerDetails.get(tracker.id);
  if (!detail) {
    return `<p class="text-xs opacity-60">${t('tracker.fetchingKey')}</p>`;
  }
  return `
    <details class="text-xs rounded-lg border border-base-300 p-2"
             data-detail="device-key:${escHtml(tracker.id)}">
      <summary class="cursor-pointer font-medium">${t('tracker.showKey')}</summary>
      <p class="font-mono break-all mt-2 select-all">${escHtml(detail.device_key)}</p>
      <p class="opacity-60 mt-2">${t('tracker.keyNote')}</p>
    </details>`;
}

/**
 * A vehicle's location, as somewhere you can actually go.
 *
 * Google rather than a map link back into this app: this is the row somebody
 * reads when a bus is not where it should be and they are about to drive to it.
 */
function mapsLink(position: { lat: number; lon: number }): string {
  const query = `${position.lat.toFixed(6)},${position.lon.toFixed(6)}`;
  return `<a class="link break-all font-mono"
    href="${escHtml(`https://www.google.com/maps/search/?api=1&query=${query}`)}"
    target="_blank" rel="noopener">${escHtml(
      `${position.lat.toFixed(5)}, ${position.lon.toFixed(5)}`
    )}</a>`;
}

/** One of the tracker's vehicles: where it is, and what it is running. */
export function renderVehicle(
  ctx: RenderContext,
  position: VehiclePosition
): string {
  const feed = ctx.session.scheduledFeed;
  const routeId =
    position.routeId ??
    (position.tripId ? feed?.trips.get(position.tripId)?.route_id : undefined);
  const route = routeId ? feed?.routes.get(routeId) : undefined;
  const stop = position.stopId ? feed?.stops.get(position.stopId) : undefined;

  return propList([
    ...vehicleProps(position, {
      positionHtml: hasPosition(position) ? mapsLink(position) : undefined,
      omitStatus: true,
    }),
    fieldRow(
      gtfsRtField('TripDescriptor', 'trip_id'),
      position.tripId
        ? entityLink(
            ctx,
            {
              type: 'trip',
              trip_id: position.tripId,
              ...(routeId ? { route_id: routeId } : {}),
            },
            feed?.trips.get(position.tripId)?.headsign || position.tripId
          )
        : notReported(t('tracker.unassigned')),
      { label: t('crumb.trip') }
    ),
    route
      ? fieldRow(
          gtfsRtField('TripDescriptor', 'route_id'),
          entityLink(
            ctx,
            { type: 'route', route_id: route.id },
            route.short_name || route.long_name || route.id
          )
        )
      : '',
    stop
      ? fieldRow(
          gtfsRtField('VehiclePosition', 'stop_id'),
          entityLink(
            ctx,
            { type: 'stop', stop_id: stop.id },
            stop.name || stop.id
          ),
          {
            label:
              VEHICLE_STATUS_LABELS[position.currentStatus ?? 2] ??
              t('tracker.at'),
          }
        )
      : '',
    // The service date of the trip being run, when the producer reports one.
    // Data about the trip, not part of what identifies the vehicle.
    position.startDate
      ? fieldRow(
          gtfsRtField('TripDescriptor', 'start_date'),
          escHtml(position.startDate),
          { label: t('tracker.serviceDate') }
        )
      : '',
  ]);
}

/**
 * Where the tracker is reporting from.
 *
 * *Every* vehicle it is reporting, not the first one found. One credential can
 * be carrying a whole fleet (a producer running fifty trains under one tracker
 * is the case this exists for), and a page that showed one of them would be
 * silently hiding the other forty-nine. A fleet is a list of rows, each opening
 * that vehicle's own page; a single vehicle is the tracker and is shown inline.
 */
function positionSection(
  ctx: RenderContext,
  positions: VehiclePosition[]
): TreeSection {
  if (positions.length === 0) {
    return {
      title: t('page.position'),
      body: `<p class="text-xs opacity-60">${t('tracker.notReporting', {
        seconds: Math.round(CONFIG.TRACKER_STALE_MS / 1000),
      })}</p>`,
    };
  }

  if (positions.length === 1) {
    return {
      title: t('page.position'),
      body: renderVehicle(ctx, positions[0]),
    };
  }

  const feed = ctx.session.scheduledFeed;
  const rows = [...positions]
    .sort((a, b) =>
      (a.label || a.vehicleId).localeCompare(
        b.label || b.vehicleId,
        undefined,
        { numeric: true }
      )
    )
    .map((position) => {
      const trip = position.tripId
        ? feed?.trips.get(position.tripId)
        : undefined;
      const routeId = position.routeId ?? trip?.route_id;
      const route = routeId ? feed?.routes.get(routeId) : undefined;
      const sublabel = [
        route?.short_name || route?.long_name || routeId,
        trip?.headsign || position.tripId,
      ]
        .filter(Boolean)
        .join(' - ');
      const age =
        position.timestamp === undefined
          ? ''
          : `<span class="text-xs opacity-60 tabular-nums" data-since="${position.timestamp * 1000}">${escHtml(
              formatRelative(position.timestamp * 1000)
            )}</span>`;
      return entityRow(ctx, {
        state: { type: 'vehicle', vehicle_key: position.key },
        label: position.label || position.vehicleId,
        ...(sublabel ? { sublabel } : {}),
        badgeHtml: age,
      });
    });

  return { title: t('tracker.vehicles'), body: entityRowList(rows, '') };
}

/**
 * What this tracker is scheduled to run, as rules rather than as days.
 *
 * The standing arrangement is the tracker's own property; which dates it covers
 * is the calendar's question, and the link goes there. A trip the loaded
 * schedule has lost still lists, as its bare id: a feed can be reloaded out
 * from under a rule, and that is exactly when somebody needs to see it.
 */
function assignmentsSection(
  ctx: RenderContext,
  trackerId: string
): TreeSection {
  const session = ctx.session;
  if (!session.rules) {
    return {
      title: t('trip.assignments'),
      body: `<p class="text-xs opacity-60">${t('common.loading')}</p>`,
    };
  }

  const rules = [...session.rules.values()].filter(
    (r) => r.tracker_id === trackerId
  );
  const rows = rules.map((rule) => {
    const trip = session.scheduledFeed?.trips.get(rule.trip_id);
    return entityRow(ctx, {
      // A trip the loaded schedule has lost has no page, so the row is its
      // bare id rather than a link that would go nowhere.
      ...(trip
        ? {
            state: {
              type: 'trip' as const,
              trip_id: rule.trip_id,
              route_id: trip.route_id,
            },
          }
        : {}),
      label: trip
        ? trip.raw.trip_short_name?.trim() || trip.headsign || rule.trip_id
        : rule.trip_id,
      sublabel: `${describeRecurrence(rule)} - ${formatWindow(rule.start_time, rule.end_time)}`,
      actionsHtml: `${actionButton('assign:edit', String(rule.id), t('common.edit'))}
        ${actionButton('assign:delete', String(rule.id), t('common.delete'), 'btn-outline btn-error')}`,
    });
  });

  return {
    title: t('trip.assignments'),
    body: entityRowList(rows, t('tracker.noAssignments')),
  };
}

export function trackerPage(
  ctx: RenderContext,
  state: Extract<PageState, { type: 'tracker' }>
): TreePage {
  const eyebrow = t('crumb.tracker');
  const tracker = ctx.session.trackers.get(state.tracker_id);
  if (!tracker) {
    // An empty map is the list not having arrived, which is exactly what
    // `breadcrumbs.validateState` lets through; saying "not in the feed" for
    // one round trip contradicts it.
    return {
      eyebrow,
      title: state.tracker_id,
      sections: [
        {
          body:
            ctx.session.trackers.size === 0
              ? `<p class="text-sm opacity-60">${t('page.loadingTrackers')}</p>`
              : missing(t('page.tracker', { id: state.tracker_id })),
        },
      ],
    };
  }

  const positions = ctx.session.vehiclesFor(tracker.id);

  return {
    eyebrow,
    title: tracker.nickname,
    titleExtra: livenessBadge(trackerLiveness(ctx.session, tracker.id)),
    sections: [
      {
        body: `<div class="flex flex-wrap gap-2">
          ${actionButton('tracker:edit', tracker.id, t('tracker.rename'))}
          ${actionButton('tracker:delete', tracker.id, t('common.delete'), 'btn-outline btn-error')}
        </div>`,
      },
      positionSection(ctx, positions),
      assignmentsSection(ctx, tracker.id),
      {
        title: t('tracker.provisioning'),
        body: `<div class="space-y-2">
          ${actionButton('tracker:provision', tracker.id, t('tracker.showQr'), 'btn-primary')}
          ${renderDeviceKey(ctx, tracker)}
        </div>`,
      },
    ],
  };
}
