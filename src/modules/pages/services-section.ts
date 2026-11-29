/**
 * When a set of trips runs: one row per service, in cascade order. Used by the
 * route and stop pages. A service is not an object this app browses, so a row
 * is a fact rather than a link.
 */

import type { Trip } from 'gtfs-zone-web-common/gtfs/scheduled';
import { weekdaysLabel } from 'gtfs-zone-web-common/gtfs/service-days';
import { entityRow } from 'gtfs-zone-web-common/gtfs/entity-row';
import {
  listSection,
  type TreeSection,
} from 'gtfs-zone-web-common/gtfs/tree-page';
import { servicesForTrips } from '../service-catalog';
import { CONFIG } from '../../config';
import type { RenderContext } from '../render-context';
import { t } from '../../i18n/messages';

export function servicesSections(
  ctx: RenderContext,
  trips: Trip[]
): TreeSection[] {
  const feed = ctx.session.scheduledFeed;
  const services = feed ? servicesForTrips(feed, trips) : [];
  if (services.length === 0) {
    return [];
  }
  return [
    listSection(t('page.serviceCalendar'), {
      name: 'services',
      items: services,
      row: (service) =>
        entityRow(ctx, {
          label: service.id,
          sublabel: weekdaysLabel(service.days, CONFIG.WEEK_START),
          ...(service.start && service.end
            ? {
                badge: t('days.range', {
                  start: service.start,
                  end: service.end,
                }),
              }
            : {}),
        }),
      searchText: (service) => service.id,
      empty: '',
    }),
  ];
}
