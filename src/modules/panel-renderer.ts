/**
 * The right panel's object pages: one dispatcher over `PageState`.
 *
 * The host, the realtime index, the live relative times and the route-strip
 * hover are `gtfs-zone-web-common`'s `RtPanel`. `home` is the feed itself, so
 * the panel always has a page to render, and pages emit `data-action` buttons
 * whose writes `actions.ts` owns.
 */

import type { PageState } from '../types/page-state';
import { RtPanel } from 'gtfs-zone-web-common/gtfs/rt-panel';
import type { TreePage } from 'gtfs-zone-web-common/gtfs/tree-page';
import { agencyPage } from 'gtfs-zone-web-common/gtfs/agency-page';
import { feedInfoPage } from 'gtfs-zone-web-common/gtfs/feed-info-page';
import { schedulePage } from 'gtfs-zone-web-common/gtfs/schedule-page';
import { tripPage } from 'gtfs-zone-web-common/gtfs/trip-page';
import { tripModificationsPage } from 'gtfs-zone-web-common/gtfs/trip-modifications';
import { vehiclePage } from 'gtfs-zone-web-common/gtfs/vehicle-page';
import {
  serviceAlertsPage,
  tripUpdatesPage,
  vehiclePositionsPage,
} from 'gtfs-zone-web-common/gtfs/realtime-node-page';
import { CONFIG } from '../config';
import type { VehiclePosition } from '../map-controller';
import type { FeedSession } from './feed-session';
import type { RenderContext, RtIndex } from './render-context';
import { rtPageHooks } from './render-context';
import { managedAlertsSection, managedOrRtAlertPage } from './pages/alert-page';
import { renderRoutePage } from './pages/route-page';
import { renderStopPage } from './pages/stop-page';
import { trackerPage } from './pages/tracker-page';
import { vehicleSections } from './pages/vehicle-page';
import {
  feedHomePage,
  publishedEndpoint,
  scheduleSections,
} from './pages/feed-page';
import { tripSections } from './pages/trip-page';

export interface PanelRendererHooks {
  /** Navigate to a page, as if the user had clicked it on the map. */
  navigate: (state: PageState) => void;
  /** The full hash for a page, so links are real links. */
  href: (state: PageState) => string;
  /** Light a stop on the map while its route-strip row is hovered. */
  hoverStop: (stop_id: string | null) => void;
  /** Run a write, named by the button that asked for it. */
  action: (action: string, arg: string) => void;
}

// `change` covers every managed update, `vehicles` the live fleet,
// `assignments` an expanded calendar window and `scheduleloaded` the parsed
// zip. `vehicles` is separate from `change` because it fires per pushed fix,
// which the map wants and most of the rest of the app does not.
const SESSION_EVENTS = [
  'change',
  'vehicles',
  'assignments',
  'scheduleloaded',
] as const;

export class PanelRenderer extends RtPanel<PageState, VehiclePosition> {
  constructor(
    host: HTMLElement,
    session: FeedSession,
    hooks: PanelRendererHooks
  ) {
    super(host, session, SESSION_EVENTS, {
      ...hooks,
      renderPage: (state, rt) =>
        renderPage({ session, href: hooks.href }, rt, state),
    });
  }
}

/** `rt` builds the realtime index; only the cases that read it call it. */
function renderPage(
  ctx: RenderContext,
  rt: () => RtIndex,
  state: PageState
): TreePage {
  const links = rtPageHooks(ctx.session);
  switch (state.type) {
    case 'home':
      return feedHomePage(ctx);
    case 'schedule':
      // The source and its load are the managed schedule block below.
      return schedulePage(ctx, {
        source: null,
        extraSections: scheduleSections(ctx),
      });
    case 'feed_info':
      return feedInfoPage(ctx);
    case 'agency':
      return agencyPage(ctx, state.agency_id);
    case 'vehicle_positions':
      return vehiclePositionsPage(ctx, rt(), {
        endpoint: null,
        noEndpoint: publishedEndpoint(ctx, 'vehicle_positions'),
        vehicleLink: links.vehicleLink,
      });
    case 'trip_updates':
      return tripUpdatesPage(ctx, rt(), {
        endpoint: null,
        noEndpoint: publishedEndpoint(ctx, 'trip_updates'),
        tripLink: links.tripLink,
      });
    case 'service_alerts':
      return serviceAlertsPage(ctx, {
        endpoint: null,
        noEndpoint: publishedEndpoint(ctx, 'service_alerts'),
        list: managedAlertsSection(ctx),
      });
    case 'route':
      return renderRoutePage(ctx, rt(), state);
    case 'stop':
      return renderStopPage(ctx, rt(), state);
    case 'trip':
      return tripPage<PageState, VehiclePosition>(ctx, rt(), state, {
        weekStart: CONFIG.WEEK_START,
        vehicleLink: links.vehicleLink,
        extraSections: tripSections(ctx, state),
      });
    case 'alert':
      return managedOrRtAlertPage(ctx, state);
    case 'trip_modifications':
      return tripModificationsPage(ctx, state.modifications_id);
    case 'tracker':
      return trackerPage(ctx, state);
    case 'vehicle':
      return vehiclePage(ctx, rt(), state.vehicle_key, {
        extraSections: (vehicle) => vehicleSections(ctx, vehicle),
      });
  }
}
