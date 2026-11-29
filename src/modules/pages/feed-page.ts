/**
 * The feed's pages: Home (the feed itself), plus what the Schedule page and
 * the three realtime nodes add to the shared tree pages.
 *
 * Home names the feed, then its trackers, then the four tree nodes. The facts
 * about where the schedule comes from live on the Schedule page, and each
 * published realtime URL on its own node.
 *
 * What this browser parsed out of the zip is deliberately not reported next
 * to gtfs-zone-rt-api's load: the two can legitimately disagree, and the shared
 * Schedule page reports the parse.
 */

import { CONFIG } from '../../config';
import type { Feed, GtfsUpload } from '../../types/api';
import type { RenderContext } from '../render-context';
import {
  escHtml,
  prop,
  propList,
} from 'gtfs-zone-web-common/gtfs/entity-render';
import { entityRow, entityRowList } from 'gtfs-zone-web-common/gtfs/entity-row';
import {
  listSection,
  type TreePage,
  type TreeSection,
} from 'gtfs-zone-web-common/gtfs/tree-page';
import {
  treeNodeRows,
  type TreeNodeState,
} from 'gtfs-zone-web-common/gtfs/realtime-node-page';
import {
  actionButton,
  isoWithAge,
  livenessBadge,
  loadStatusBadge,
  personLabel,
  trackerLiveness,
} from '../managed-render';
import { resolveRealtimeUrl } from 'gtfs-zone-web-common/gtfs/feed-url-resolve';
import { renderEndpointUrl } from 'gtfs-zone-web-common/gtfs/endpoint-status';
import { isHosted, publicScheduleUrl, sourceLabel } from '../feed-source';
import { formatBytes } from 'gtfs-zone-web-common/gtfs/feed-download';
import { assignmentCounts } from '../service-catalog';
import { t } from '../../i18n/messages';

/** Where a section heading's `(?)` sends a reader who wants the whole thing. */
const SCHEDULE_REFERENCE_URL =
  'https://gtfs.org/documentation/schedule/reference/';
const REALTIME_REFERENCE_URL =
  'https://gtfs.org/documentation/realtime/reference/';

/** The reference's own words, so this app is not paraphrasing the spec. */
const SCHEDULE_TOOLTIP = t('feed.scheduleTooltip');
const REALTIME_TOOLTIP = t('feed.realtimeTooltip');

/**
 * A section heading's `(?)`, using the same trigger markup `spec-field.ts`
 * emits so `utils/tooltip-position.ts`'s portal picks it up with no new code.
 * The glyph is the link, matching `specLabelContent`, where the label is.
 */
function docsTooltip(url: string, content: string): string {
  return `<span class="field-tooltip-trigger ml-1 align-middle text-xs opacity-60"
    tabindex="0" data-tooltip-content="${escHtml(content)}"
    ><a class="link link-hover" href="${escHtml(url)}" target="_blank"
      rel="noopener noreferrer">(?)</a></span>`;
}

/** A schedule URL, shown as the URL itself so it can be read and copied. */
function urlRow(label: string, url: string): string {
  return prop(label, renderEndpointUrl(url));
}

// ─── Uploads ─────────────────────────────────────────────────────────────────

/** Who uploaded it, if the members list happens to name them. */
function uploaderLabel(ctx: RenderContext, upload: GtfsUpload): string {
  const id = upload.uploaded_by_user_id;
  if (id === null) {
    return t('feed.goneUploader');
  }
  const member = ctx.session.members?.members.find((m) => m.user_id === id);
  return member ? personLabel(member) : t('feed.user', { id });
}

/** One upload as a line: what it was, how big, when, and by whom. */
function uploadLine(ctx: RenderContext, upload: GtfsUpload): string {
  return `${escHtml(upload.original_filename)} - ${escHtml(
    formatBytes(upload.size_bytes)
  )} - ${isoWithAge(upload.uploaded_at)} - ${escHtml(uploaderLabel(ctx, upload))}`;
}

/**
 * Re-download a linked feed's zip.
 *
 * Disabled while gtfs-zone-rt-api's own load is running, which the event stream
 * reports as it happens. Queueing a second load on top of one already in
 * flight does nothing — gtfs-zone-static-importer's task is a singleton per feed — so a
 * button that offered it would be lying about what it does.
 */
function reloadButton(feed: Feed): string {
  const running = feed.load?.status === 'running';
  return actionButton(
    'feed:reload',
    '',
    running ? t('feed.reloading') : t('feed.reload'),
    'btn-outline',
    running
  );
}

/**
 * The uploads this feed has kept, newest first, with the way back to any of
 * them.
 *
 * A disclosure, and inside the schedule section: an upload is a fact about
 * where the schedule came from, and the only one that is history rather than
 * current state. Rendered for a feed that has any, not only for a hosted one:
 * a feed switched back to a URL still has its history, and that history is the
 * only way to undo the switch.
 *
 * `ctx.session.uploads` carries three states: `undefined` while the request is
 * still out, `null` if it failed, and the array once it has loaded. A failure
 * gets a retry button rather than a spinner that never resolves.
 */
function renderHistory(ctx: RenderContext, feed: Feed): string {
  const uploads = ctx.session.uploads;
  if (uploads === undefined) {
    return isHosted(feed)
      ? `<p class="text-xs opacity-60">${t('feed.loadingHistory')}</p>`
      : '';
  }
  if (uploads === null) {
    return `
      <p class="text-xs opacity-60">
        ${t('feed.historyFailed')}
        ${actionButton('feed:retry-uploads', '', t('feed.retry'), 'btn-ghost btn-xs')}
      </p>`;
  }
  if (uploads.length === 0) {
    return '';
  }

  const shown = uploads.slice(0, CONFIG.UPLOAD_HISTORY_MAX);
  const rows = shown.map((upload) =>
    entityRow(ctx, {
      label: upload.original_filename,
      sublabel: `${formatBytes(upload.size_bytes)} - ${uploaderLabel(ctx, upload)}`,
      badgeHtml: upload.is_current
        ? `<span class="badge badge-xs badge-success">${t('feed.serving')}</span>`
        : `<span class="text-xs opacity-60">${isoWithAge(upload.uploaded_at)}</span>`,
      actionsHtml: upload.is_current
        ? ''
        : `${actionButton('upload:activate', upload.id, t('feed.serve'))}
           ${actionButton('upload:delete', upload.id, t('common.delete'), 'btn-ghost btn-error')}`,
    })
  );

  return `
    <details class="text-xs rounded-lg border border-base-300 p-2" data-detail="feed:uploads">
      <summary class="cursor-pointer font-medium">${t('feed.history', { count: uploads.length })}</summary>
      <div class="mt-1">
        ${entityRowList(rows, t('feed.noUploads'))}
        ${
          uploads.length > shown.length
            ? `<p class="text-xs opacity-50">${t('feed.olderHidden', { count: uploads.length - shown.length })}</p>`
            : ''
        }
      </div>
    </details>`;
}

/**
 * The schedule, whole: where it comes from, where a consumer gets it, and what
 * gtfs-zone-rt-api's loader last made of it.
 *
 * The two kinds of source answer the same question differently — a linked feed
 * shows the URL it is downloaded from, a hosted feed shows the URL this app
 * publishes — and the load rows below them are the same either way. Every load
 * field is shown, including the ones that are null most of the time:
 * `next_retry_at` with a value is the difference between a load that failed and
 * gave up and one that failed and is coming back.
 */
function scheduledSection(ctx: RenderContext, feed: Feed): TreeSection {
  const hosted = isHosted(feed);
  const published = publicScheduleUrl(feed);
  const current = feed.current_upload;
  const load = feed.load;
  const scheduledFeed = ctx.session.scheduledFeed;

  const rows = [prop(t('feed.source'), escHtml(sourceLabel(feed)))];
  if (scheduledFeed) {
    const counts = assignmentCounts(ctx.session, scheduledFeed.trips.keys());
    rows.push(
      prop(
        t('feed.tripsAssigned'),
        counts
          ? t('feed.assignedOf', {
              assigned: counts.assigned,
              total: counts.total,
            })
          : '—'
      )
    );
  }
  if (hosted) {
    rows.push(
      published
        ? urlRow(t('feed.publishedAt'), published)
        : prop(
            t('feed.publishedAt'),
            `<span class="opacity-40">${t('feed.nothingUploaded')}</span>`
          )
    );
    rows.push(
      current
        ? prop(t('feed.servingLabel'), uploadLine(ctx, current))
        : prop(
            t('feed.servingLabel'),
            `<span class="opacity-40">${t('feed.nothingUploaded')}</span>`
          )
    );
  } else {
    rows.push(urlRow(t('feed.downloadedFrom'), feed.static_feed_url ?? '—'));
  }

  if (load) {
    rows.push(prop(t('feed.lastLoaded'), isoWithAge(load.last_loaded_at)));
    // `isoWithAge` counts in both directions, so a start in the past reads as
    // an elapsed time while a retry in the future reads as a countdown. Both
    // are driven by the panel's own ticker, so a running load shows itself
    // running without the stream having to say anything.
    rows.push(prop(t('feed.started'), isoWithAge(load.started_at)));
    if (load.next_retry_at) {
      rows.push(prop(t('feed.nextRetry'), isoWithAge(load.next_retry_at)));
    }
    rows.push(prop(t('feed.timezone'), escHtml(load.timezone ?? '—')));
  }

  const editor = new URLSearchParams({ load: published ?? '' });

  return {
    title: 'GTFS Scheduled',
    titleExtra: docsTooltip(SCHEDULE_REFERENCE_URL, SCHEDULE_TOOLTIP),
    body: `<div class="space-y-2">
      ${
        load?.error_message
          ? `<div class="alert alert-error alert-sm text-xs"><span>${escHtml(
              load.error_message
            )}</span></div>`
          : ''
      }
      ${
        published
          ? ''
          : `<p class="text-xs opacity-60">${t('feed.noSchedule')}</p>`
      }
      ${propList(rows)}
      <div class="flex flex-wrap gap-2 pt-1">
        ${actionButton('feed:replace-schedule', '', t('feed.upload'))}
        ${actionButton('feed:link-schedule', '', t('feed.link'))}
        ${hosted ? '' : reloadButton(feed)}
        ${published ? actionButton('feed:copy-schedule-url', '', t('feed.copyUrl')) : ''}
        <a class="btn btn-xs btn-outline" target="_blank" rel="noopener"
           href="${escHtml(`${CONFIG.EDITOR_BASE}/#${editor.toString()}`)}">${t('feed.openEditor')}</a>
      </div>
      ${renderHistory(ctx, feed)}
    </div>`,
  };
}

// ─── Home ────────────────────────────────────────────────────────────────────

/**
 * Every tracker on the feed, reporting or not.
 *
 * A tracker with no fix has no coordinates and so is not on the map at all,
 * which makes this list the only place it exists.
 */
function trackersSection(ctx: RenderContext): TreeSection {
  const trackers = [...ctx.session.trackers.values()].sort((a, b) =>
    a.nickname.localeCompare(b.nickname)
  );
  return listSection(
    t('feed.trackers'),
    {
      name: 'trackers',
      items: trackers,
      row: (tracker) =>
        entityRow(ctx, {
          state: { type: 'tracker', tracker_id: tracker.id },
          label: tracker.nickname,
          badgeHtml: livenessBadge(trackerLiveness(ctx.session, tracker.id)),
        }),
      searchText: (tracker) => tracker.nickname,
      empty: t('feed.noTrackers'),
    },
    {
      body: `<div class="pb-1">${actionButton('tracker:new', '', t('feed.newTracker'))}</div>`,
    }
  );
}

/** Where the zip is up to, as Home's Schedule row says it. */
function scheduleState(ctx: RenderContext): TreeNodeState {
  const session = ctx.session;
  const type = 'schedule';
  if (session.scheduleError) {
    return {
      type,
      state: t('feed.scheduleFailed', { error: session.scheduleError }),
    };
  }
  if (session.scheduledFeed) {
    return {
      type,
      state: t('feed.scheduleLoaded'),
      since: session.scheduleLoadedAt ?? undefined,
    };
  }
  return { type, state: t('feed.downloading') };
}

/** Whether the feed publishes a realtime node's endpoint. */
function publishedState(
  type: Exclude<TreeNodeState['type'], 'schedule'>,
  url: string
): TreeNodeState {
  return {
    type,
    state: url ? t('feed.published') : t('feed.notPublished'),
  };
}

/**
 * The visualizer link is built from the feed's own URLs rather than from
 * anything this app holds, so it keeps working for whoever it is sent to.
 */
function viewerUrl(feed: Feed): string {
  // `static=` rather than `scheduled=`: the deployed viz reads both.
  const viz = new URLSearchParams({
    static: publicScheduleUrl(feed) ?? '',
    rt_vp: resolveRealtimeUrl(feed.vehicle_positions_url, CONFIG.RT_BASE),
    rt_tu: resolveRealtimeUrl(feed.trip_updates_url, CONFIG.RT_BASE),
    rt_al: resolveRealtimeUrl(feed.service_alerts_url, CONFIG.RT_BASE),
  });
  return `${CONFIG.VIZ_BASE}/#${viz.toString()}`;
}

/**
 * What this reader may do to the feed. `can_manage` is the permission rather
 * than the fact, so an admin working on somebody else's feed gets the
 * owner-only buttons.
 */
function actionsSection(feed: Feed): TreeSection {
  return {
    title: t('feed.feed'),
    body: `<div class="flex flex-wrap gap-2">
      ${actionButton('feed:edit', '', t('common.edit'))}
      ${feed.can_manage ? actionButton('feed:delete', '', t('common.delete'), 'btn-outline btn-error') : ''}
      <a class="btn btn-xs btn-outline" target="_blank" rel="noopener"
         href="${escHtml(viewerUrl(feed))}">${t('feed.openViewer')}</a>
    </div>`,
  };
}

export function feedHomePage(ctx: RenderContext): TreePage {
  const feed = ctx.session.feed;
  if (!feed) {
    return {
      eyebrow: t('crumb.feed'),
      title: t('feed.feed'),
      sections: [
        {
          body: `<p class="text-base-content/50 text-sm text-center py-8">${t('feed.noFeed')}</p>`,
        },
      ],
    };
  }

  const ownerName = feed.owner_name ?? t('feed.user', { id: feed.owner_id });
  const owner = feed.is_owner
    ? t('feed.you')
    : feed.can_manage
      ? t('feed.mayManage', { name: ownerName })
      : ownerName;

  return {
    eyebrow: t('crumb.feed'),
    title: feed.feed_name,
    titleExtra: loadStatusBadge(feed.load, 'badge-xs'),
    sections: [
      {
        body: `<p class="text-xs opacity-70">${t('feed.ownedBy', { owner: escHtml(owner) })}</p>`,
      },
      trackersSection(ctx),
      {
        body: treeNodeRows(ctx, [
          scheduleState(ctx),
          publishedState('vehicle_positions', feed.vehicle_positions_url),
          publishedState('trip_updates', feed.trip_updates_url),
          publishedState('service_alerts', feed.service_alerts_url),
        ]),
      },
      actionsSection(feed),
    ],
  };
}

// ─── Schedule ────────────────────────────────────────────────────────────────

/** What the Schedule page adds: the managed source, its load and its uploads. */
export function scheduleSections(ctx: RenderContext): TreeSection[] {
  const feed = ctx.session.feed;
  return feed ? [scheduledSection(ctx, feed)] : [];
}

// ─── GTFS Realtime ───────────────────────────────────────────────────────────

/** The URLs a realtime node's endpoint is published at. */
const NODE_URLS = {
  vehicle_positions: 'vehicle_positions_url',
  trip_updates: 'trip_updates_url',
  service_alerts: 'service_alerts_url',
} as const;

/**
 * A realtime node's published URL. Stored as a bare path so a link works in
 * whichever environment opens it, so it resolves against the RT base.
 */
export function publishedEndpoint(
  ctx: RenderContext,
  node: keyof typeof NODE_URLS
): string {
  const feed = ctx.session.feed;
  const url = feed?.[NODE_URLS[node]];
  if (!url) {
    return `<p class="text-xs opacity-60">${t('feed.notPublished')}</p>`;
  }
  return `<div class="space-y-1">
    ${propList([prop(t('feed.publishedAt'), renderEndpointUrl(url, { rtBase: CONFIG.RT_BASE }))])}
    <p class="text-xs opacity-60">${t('feed.publishedNote')} ${docsTooltip(REALTIME_REFERENCE_URL, REALTIME_TOOLTIP)}</p>
  </div>`;
}
