import { PageStateManager } from 'gtfs-zone-web-common/ui/page-state-manager';
import { createPageStateCodec } from 'gtfs-zone-web-common/ui/page-state-schema';
import type { BreadcrumbItem } from 'gtfs-zone-web-common/ui/breadcrumb-trail';
import { TREE_PAGE_SPECS } from 'gtfs-zone-web-common/gtfs/tree-location';
import type { ModalState, PageLocation, PageState } from '../types/page-state';

/**
 * Rewrites retired links: the alerts modal is now the Service alerts page, and
 * a vehicle no longer carries its tracker.
 */
function migrate(params: URLSearchParams): URLSearchParams {
  if (params.get('modal') === 'alerts') {
    params.delete('modal');
    params.set('type', 'service_alerts');
  }
  if (params.get('type') === 'vehicle') {
    params.delete('tracker');
  }
  return params;
}

/**
 * The hash names the page with an explicit `type` param. An unknown type, such
 * as a retired list page, falls back to home.
 */
const pageStateCodec = createPageStateCodec<PageLocation, ModalState>({
  typeParam: 'type',
  pages: {
    ...TREE_PAGE_SPECS,
    tracker: { tracker_id: 'tracker' },
  },
  modals: {
    help: { page: { param: 'modal_page', optional: true } },
  },
  migrate,
});

export type AppPageStateManager = PageStateManager<
  PageState,
  BreadcrumbItem<PageState>
>;

/** The one manager AppState owns, synced to the hash. */
export function createPageStateManager(): AppPageStateManager {
  return new PageStateManager({ codec: pageStateCodec, enableUrlSync: true });
}
