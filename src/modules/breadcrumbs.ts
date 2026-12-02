/**
 * Synchronous breadcrumb building and focus validation against the session.
 *
 * Our whole model is in memory (parsed GTFS plus the API objects the session
 * holds), so both of these are plain reads rather than the async, database
 * backed lookups gtfs-zone-editor needs.
 */

import type { PageState } from '../types/page-state';
import type { BreadcrumbItem } from 'gtfs-zone-web-common/ui/breadcrumb-trail';
import {
  rtAlertHeader,
  rtTreeCrumbs,
  scheduledCrumbSource,
  truncateCrumb,
  validateTreeLocation,
  type RtTreeSource,
} from 'gtfs-zone-web-common/gtfs/breadcrumbs';
import { vehicleDisplayName } from 'gtfs-zone-web-common/gtfs/entity-render';
import { tripInRealtime } from 'gtfs-zone-web-common/gtfs/trip-page';
import { tripModificationsLabel } from 'gtfs-zone-web-common/gtfs/trip-modifications';
import type { FeedSession } from './feed-session';
import { t } from '../i18n/messages';

function home(session: FeedSession): BreadcrumbItem<PageState> {
  return {
    typeLabel: t('crumb.feed'),
    label: truncateCrumb(session.feed?.feed_name ?? t('crumb.feed')),
    pageState: { type: 'home' },
  };
}

/** Nickname is the label a tracker shows; the surrogate is the fallback. */
export function trackerLabel(session: FeedSession, trackerId: string): string {
  return session.trackers.get(trackerId)?.nickname || trackerId;
}

/** A managed alert's header, else the decoded one, else null. */
function alertLabel(session: FeedSession, alertId: string): string | null {
  const managed = session.serviceAlerts.get(alertId);
  if (managed) {
    return managed.header_text || t('alerts.fallback', { id: alertId });
  }
  return rtAlertHeader(session.alerts, alertId);
}

/** The schedule, live trackers and managed alerts, as the shared tree reads them. */
function treeSource(session: FeedSession): RtTreeSource {
  const feed = session.scheduledFeed;
  return {
    ...scheduledCrumbSource(feed),
    hasFeedInfo: () => (feed?.feedInfo.length ?? 0) > 0,
    vehicle(key) {
      const vehicle = session.vehicles.get(key);
      return vehicle
        ? { label: vehicle.label || vehicleDisplayName(feed, vehicle) }
        : null;
    },
    alert(alertId) {
      const label = alertLabel(session, alertId);
      return label === null ? null : { label };
    },
    tripModifications(id) {
      const record = session.tripModifications.get(id);
      return record ? { label: tripModificationsLabel(record) } : null;
    },
    realtimeTrip: (loc) => tripInRealtime(session, loc),
  };
}

export function buildBreadcrumbs(
  session: FeedSession,
  state: PageState
): BreadcrumbItem<PageState>[] {
  switch (state.type) {
    case 'home':
      return [];
    case 'tracker':
      return [
        home(session),
        {
          typeLabel: t('crumb.tracker'),
          label: truncateCrumb(trackerLabel(session, state.tracker_id)),
          pageState: state,
        },
      ];
    default:
      return [home(session), ...rtTreeCrumbs(treeSource(session), state)];
  }
}

/**
 * Whether a focus still names something the session can render.
 *
 * The schedule-side variants are checked against the parsed feed, so they
 * answer false until the zip has finished, which is why the caller re-checks
 * on `scheduleloaded` rather than dropping a pending focus on the first miss.
 *
 * A tracker or alert is checked against the API list once it has arrived, and
 * accepted while it is empty: an empty map is "not fetched yet" as often as it
 * is "no such object", and a good link should not be discarded by a slow
 * request.
 */
export function validateState(session: FeedSession, state: PageState): boolean {
  switch (state.type) {
    case 'tracker':
      return (
        session.trackers.size === 0 || session.trackers.has(state.tracker_id)
      );
    case 'alert':
      return (
        (session.serviceAlerts.size === 0 && session.alerts.size === 0) ||
        validateTreeLocation(treeSource(session), state)
      );
    default:
      return validateTreeLocation(treeSource(session), state);
  }
}
