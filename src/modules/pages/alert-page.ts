/**
 * The alert page: the managed alert this app owns, falling back to
 * `gtfs-zone-web-common`'s decoded GTFS-RT alert page.
 *
 * Two objects share this file and this `PageState` variant, which is worth
 * being explicit about. The *managed* alert is a row in gtfs-zone-rt-api with a numeric
 * id, and it is what this app creates, browses and publishes. The `AlertRecord`
 * is what a consumer decoding the published feed sees. Here they are the same
 * disruption seen from two ends, so `alert_id` is `String(Alert.id)` and the
 * managed row is what the page shows.
 *
 * The one trap: gtfs-zone-rt-api numbers the entities in the published GTFS-RT feed
 * positionally (`entity.id = str(i)`), so an `AlertRecord.id` is *not* an
 * `Alert.id`. Nothing fills `session.alerts` yet; whatever does has to key it
 * by the managed id, or the links the route and stop pages emit will point at
 * the wrong alert.
 */

import type { Alert, InformedEntity } from '../../types/api';
import type { PageState } from '../../types/page-state';
import {
  ALERT_LEVEL_LABELS,
  selectorLevel,
} from 'gtfs-zone-web-common/gtfs/alerts';
import { alertPage } from 'gtfs-zone-web-common/gtfs/alert-page';
import {
  listSection,
  type TreePage,
  type TreeSection,
} from 'gtfs-zone-web-common/gtfs/tree-page';
import type { RenderContext } from '../render-context';
import {
  emptyState,
  entityRow,
  entityRowList,
} from 'gtfs-zone-web-common/gtfs/entity-row';
import { actionButton, formatIso, rtEnumLabel } from '../managed-render';
import {
  escHtml,
  notReported,
  propList,
} from 'gtfs-zone-web-common/gtfs/entity-render';
import { fieldRow, gtfsRtField } from 'gtfs-zone-web-common/gtfs/field';
import { t } from '../../i18n/messages';

/** An enum value's label with the value itself as secondary text. */
function enumValue(enumName: string, value: string | null | undefined): string {
  if (!value) {
    return notReported();
  }
  return `${escHtml(rtEnumLabel(enumName, value))} <code class="text-xs opacity-60">${escHtml(value)}</code>`;
}

/** The managed alert's own window, which is one period rather than a list. */
function renderManagedWindow(alert: Alert): string {
  if (!alert.active_period_start && !alert.active_period_end) {
    return `<p class="text-xs opacity-60">${t('alert.noWindow')}</p>`;
  }
  return propList([
    fieldRow(
      gtfsRtField('TimeRange', 'start'),
      escHtml(
        alert.active_period_start
          ? formatIso(alert.active_period_start)
          : t('alert.always')
      ),
      { label: t('alert.from') }
    ),
    fieldRow(
      gtfsRtField('TimeRange', 'end'),
      escHtml(
        alert.active_period_end
          ? formatIso(alert.active_period_end)
          : t('alert.openEnded')
      ),
      { label: t('alert.until') }
    ),
  ]);
}

/**
 * One informed entity from the API, as a row pointing at what it names.
 *
 * The API's row is flat where GTFS-RT nests the trip descriptor, so the trip
 * half is `trip_id` / `trip_route_id` / `trip_start_date` rather than a `trip`
 * object. Everything it names is a string the feed's own author typed, and none
 * of it is validated against the zip, so an id that resolves becomes a link to
 * its page and one that does not is still shown as what was entered.
 *
 * The row links the most specific object it names — a trip over a route over a
 * stop — and everything else it says becomes the second line. That is the back
 * reference: the route page lists the alert, and this lists the route.
 */
function renderAffectedEntity(ctx: RenderContext, e: InformedEntity): string {
  // `alertId:entityId`: an entity is addressable only through its own alert,
  // which is how the server scopes the delete too.
  const arg = `${e.service_alert_id}:${e.id}`;
  const feed = ctx.session.scheduledFeed;

  const trip = e.trip_id ? feed?.trips.get(e.trip_id) : undefined;
  const route = e.route_id ? feed?.routes.get(e.route_id) : undefined;
  const stop = e.stop_id ? feed?.stops.get(e.stop_id) : undefined;

  let state: PageState | undefined;
  let label: string;
  if (trip) {
    state = { type: 'trip', trip_id: trip.trip_id, route_id: trip.route_id };
    label = trip.raw.trip_short_name?.trim() || trip.headsign || trip.trip_id;
  } else if (route) {
    state = { type: 'route', route_id: route.id };
    label = route.short_name || route.long_name || route.id;
  } else if (stop) {
    state = { type: 'stop', stop_id: stop.id };
    label = stop.name || stop.id;
  } else {
    label =
      e.trip_id ??
      e.route_id ??
      e.stop_id ??
      e.agency_id ??
      t('alert.wholeFeed');
  }

  // Everything the row did not spend on its label, so a selector that names a
  // route *and* a direction still says both.
  const rest: string[] = [];
  if (e.agency_id && label !== e.agency_id) {
    rest.push(t('alert.agency', { id: e.agency_id }));
  }
  if (e.route_type !== null) {
    rest.push(`route_type ${e.route_type}`);
  }
  if (route && !trip) {
    rest.push(`route_id ${route.id}`);
  }
  if (stop && (trip || route)) {
    rest.push(t('alert.stop', { name: stop.name || stop.id }));
  }
  if (e.direction_id !== null) {
    rest.push(t('alert.direction', { id: e.direction_id }));
  }
  if (trip && route) {
    rest.push(
      t('alert.on', { route: route.short_name || route.long_name || route.id })
    );
  }
  if (e.trip_route_id && !route) {
    rest.push(t('alert.tripRoute', { id: e.trip_route_id }));
  }
  if (e.trip_start_date) {
    rest.push(e.trip_start_date);
  }
  if (e.trip_start_time) {
    rest.push(e.trip_start_time);
  }

  // How broadly the entity applies, scored on the same selector rule the
  // decoded feed is scored on, so the two ends agree about a row's reach.
  const level = selectorLevel({
    ...(e.agency_id ? { agencyId: e.agency_id } : {}),
    ...(e.route_id ? { routeId: e.route_id } : {}),
    ...(e.route_type !== null ? { routeType: e.route_type } : {}),
    ...(e.stop_id ? { stopId: e.stop_id } : {}),
    ...(e.trip_id ? { trip: { tripId: e.trip_id } } : {}),
  });

  return entityRow(ctx, {
    ...(state ? { state } : {}),
    label,
    ...(rest.length ? { sublabel: rest.join(' - ') } : {}),
    badge: ALERT_LEVEL_LABELS[level],
    actionsHtml: actionButton(
      'entity:delete',
      arg,
      t('common.remove'),
      'btn-ghost'
    ),
  });
}

/** What the alert informs, or the count while the detail request is in flight. */
function renderAffects(ctx: RenderContext, alert: Alert): string {
  const detail = ctx.session.alertDetails.get(String(alert.id));
  const empty = t('alert.nothingNamed');
  if (!detail) {
    return alert.entity_count === 0
      ? emptyState(empty)
      : `<p class="text-xs opacity-60">${t('alert.loadingEntities', { count: alert.entity_count })}</p>`;
  }
  return entityRowList(
    detail.entities.map((e) => renderAffectedEntity(ctx, e)),
    empty
  );
}

/** Whether the managed alert's window contains this moment. */
function managedIsActive(alert: Alert, now = Date.now()): boolean {
  const start = alert.active_period_start
    ? Date.parse(alert.active_period_start)
    : null;
  const end = alert.active_period_end
    ? Date.parse(alert.active_period_end)
    : null;
  if (start !== null && now < start) {
    return false;
  }
  if (end !== null && now > end) {
    return false;
  }
  return true;
}

/** The managed alert: the row this app owns and publishes. */
function managedAlertPage(ctx: RenderContext, alert: Alert): TreePage {
  const active = managedIsActive(alert);
  return {
    eyebrow: t('crumb.alert'),
    title: alert.header_text || t('alerts.fallback', { id: alert.id }),
    titleExtra: active
      ? `<span class="badge badge-warning badge-xs">${t('alert.active')}</span>`
      : `<span class="badge badge-ghost badge-xs">${t('alert.notActive')}</span>`,
    sections: [
      {
        body: `<div class="space-y-2">
          <div class="flex flex-wrap gap-2">
            ${actionButton('alert:edit', String(alert.id), t('common.edit'))}
            ${actionButton('alert:delete', String(alert.id), t('common.delete'), 'btn-outline btn-error')}
          </div>
          ${
            alert.description_text
              ? `<p class="text-sm whitespace-pre-wrap">${escHtml(alert.description_text)}</p>`
              : ''
          }
          ${
            alert.url
              ? `<p class="text-xs"><a href="${escHtml(alert.url)}" target="_blank" rel="noopener"
                   class="link break-all">${escHtml(alert.url)}</a></p>`
              : ''
          }
        </div>`,
      },
      {
        title: t('alert.properties'),
        body: propList([
          fieldRow(
            gtfsRtField('Alert', 'cause'),
            enumValue('Cause', alert.cause)
          ),
          fieldRow(
            gtfsRtField('Alert', 'effect'),
            enumValue('Effect', alert.effect)
          ),
          fieldRow(
            gtfsRtField('Alert', 'severity_level'),
            enumValue('SeverityLevel', alert.severity_level)
          ),
        ]),
      },
      { title: t('alert.window'), body: renderManagedWindow(alert) },
      {
        title: t('alert.affects'),
        body: `<div class="space-y-2">
          ${renderAffects(ctx, alert)}
          ${actionButton('entity:add', String(alert.id), t('alert.addEntity'))}
        </div>`,
      },
    ],
  };
}

/** The managed alert, else the live payload's alert, which has its own id space. */
export function managedOrRtAlertPage(
  ctx: RenderContext,
  state: Extract<PageState, { type: 'alert' }>
): TreePage {
  const managed = ctx.session.serviceAlerts.get(state.alert_id);
  return managed
    ? managedAlertPage(ctx, managed)
    : alertPage(ctx, state.alert_id);
}

/**
 * The feed's managed alerts for the Service alerts node, newest first: an
 * alert is written about something happening now, so the most recent one is
 * the one being asked about.
 */
export function managedAlertsSection(ctx: RenderContext): TreeSection {
  const alerts = [...ctx.session.serviceAlerts.values()].sort(
    (a, b) => b.id - a.id
  );
  return listSection(
    t('alerts.title'),
    {
      name: 'managed-alerts',
      items: alerts,
      row: (alert) =>
        entityRow(ctx, {
          state: { type: 'alert', alert_id: String(alert.id) },
          label: alert.header_text || t('alerts.fallback', { id: alert.id }),
          sublabel: t('alerts.entities', { count: alert.entity_count }),
        }),
      searchText: (alert) => alert.header_text,
      empty: t('alerts.none'),
    },
    {
      body: `<div class="pb-1">${actionButton('alert:new', '', t('alerts.new'), 'btn-primary')}</div>`,
    }
  );
}

/** What the navbar badge says: the managed alerts on the selected feed. */
export function alertsBadgeCount(ctx: RenderContext): number {
  return ctx.session.feed ? ctx.session.serviceAlerts.size : 0;
}
