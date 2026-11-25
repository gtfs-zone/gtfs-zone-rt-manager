import type { WithModal } from 'gtfs-zone-web-common/ui/page-state-schema';
import type { TreeLocation } from 'gtfs-zone-web-common/gtfs/tree-location';

/**
 * Every page gtfs-zone-rt-manager can display: the shared object tree plus the
 * tracker page.
 *
 * `home` is the selected feed. The feed itself is not part of PageState: it is
 * selection, not focus, and `PageStateManager.setFeedParams()` owns it.
 *
 * `tracker` is keyed by `Tracker.id`, never the `device_key` credential. The
 * tree's `vehicle` is one live tracker vehicle, keyed by `VehiclePosition.key`.
 */
export type PageLocation =
  TreeLocation | { type: 'tracker'; tracker_id: string };

/**
 * The modals that live in the URL hash. The calendar, sharing and the feed
 * switcher are deliberately absent: the first two hold state the hash does not
 * carry, and the third edits the feed selection, which is in the hash already.
 *
 * A modal is orthogonal to the page beneath it: closing one returns to that
 * page rather than to a separate page state.
 */
export type ModalState = { type: 'help'; page?: string };

export type PageState = WithModal<PageLocation, ModalState>;
