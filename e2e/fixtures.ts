/**
 * What the mocked `/api` answers in the screenshot specs: one hosted feed
 * serving web-common's MBTA demo zip, five trackers out on bus trips that
 * run at `FIXTURE_NOW`, their assignments, two alerts and the feed's managers.
 * Typed against `src/types/api.ts`, so a change to the API's shapes fails
 * the typecheck here too.
 */

import { FIXTURE_NOW } from 'gtfs-zone-web-common/testing/helpers.js';
import type { VehiclePosition } from '../src/map-controller';
import type {
  Alert,
  Assignment,
  Feed,
  GtfsUpload,
  Me,
  Members,
  Tracker,
  TrackerDetail,
  TrackerRule,
} from '../src/types/api';

const FEED_ID = 1;
const OWNER_ID = 1;

/** `FIXTURE_NOW` as a service date and in seconds since epoch. */
const SERVICE_DATE = '2026-10-07';
const NOW_S = Math.floor(Date.parse(FIXTURE_NOW) / 1000);

export const ME: Me = {
  user_id: OWNER_ID,
  email: 'dispatch@example.org',
  display_name: 'Dispatch desk',
  is_admin: false,
  account_url: null,
};

const UPLOAD: GtfsUpload = {
  id: '01JB7M3Q8Y2V0T5N4R6K9W1XZC',
  sha256: '5b840ace73abd593b54267cd27353ac79ea2c0495eda9980151b6d5a63e57eb0',
  size_bytes: 2_341_171,
  original_filename: 'mbta-demo.zip',
  uploaded_by_user_id: OWNER_ID,
  uploaded_at: '2026-09-30T14:12:00Z',
  is_current: true,
};

const RT = `/feeds/demo-buses`;

export const FEED: Feed = {
  id: FEED_ID,
  feed_name: 'demo-buses',
  source_kind: 'hosted',
  static_feed_url: null,
  hosted_url: `https://rt.gtfs.zone${RT}/schedule.zip`,
  current_upload: UPLOAD,
  owner_id: OWNER_ID,
  owner_name: ME.display_name,
  is_owner: true,
  can_manage: true,
  vehicle_positions_url: `${RT}/vehicle-positions.pb`,
  trip_updates_url: `${RT}/trip-updates.pb`,
  service_alerts_url: `${RT}/service-alerts.pb`,
  load: {
    status: 'success',
    error_message: null,
    timezone: 'America/New_York',
    last_loaded_at: '2026-09-30T14:13:05Z',
    started_at: '2026-09-30T14:12:04Z',
    next_retry_at: null,
  },
};

/** One tracker on one trip, stopped at the stop it serves nearest 08:30. */
interface Run {
  tracker: string;
  nickname: string;
  routeId: string;
  tripId: string;
  directionId: string;
  startTime: string;
  endTime: string;
  stopSequence: number;
  stopId: string;
  lat: number;
  lon: number;
}

const RUNS: Run[] = [
  {
    tracker: '3f6c1d2a9b8e4f70a1c2d3e4f5a6b7c8',
    nickname: 'Bus 1842',
    routeId: '1',
    tripId: '78182045',
    directionId: '0',
    startTime: '08:10:00',
    endTime: '08:50:00',
    stopSequence: 12,
    stopId: '91',
    lat: 42.345331,
    lon: -71.086739,
  },
  {
    tracker: '8a1b2c3d4e5f60718293a4b5c6d7e8f9',
    nickname: 'Bus 1907',
    routeId: '39',
    tripId: '78591507',
    directionId: '1',
    startTime: '07:55:00',
    endTime: '08:38:00',
    stopSequence: 24,
    stopId: '175',
    lat: 42.350011,
    lon: -71.077432,
  },
  {
    tracker: 'c4d5e6f708192a3b4c5d6e7f8091a2b3',
    nickname: 'Bus 1655',
    routeId: '9',
    tripId: '78180942',
    directionId: '1',
    startTime: '07:56:00',
    endTime: '08:40:00',
    stopSequence: 23,
    stopId: '173',
    lat: 42.350295,
    lon: -71.073414,
  },
  {
    tracker: 'e7f8091a2b3c4d5e6f708192a3b4c5d6',
    nickname: 'Bus 1721',
    routeId: '4',
    tripId: '78172808',
    directionId: '1',
    startTime: '08:16:00',
    endTime: '08:48:00',
    stopSequence: 7,
    stopId: '21599',
    lat: 42.35257,
    lon: -71.047578,
  },
  {
    tracker: '1a2b3c4d5e6f708192a3b4c5d6e7f809',
    nickname: 'Bus 1288',
    routeId: '749',
    tripId: '78590927',
    directionId: '0',
    startTime: '08:23:00',
    endTime: '08:42:00',
    stopSequence: 4,
    stopId: '49003',
    lat: 42.346457,
    lon: -71.064695,
  },
];

/** A tracker with no trip today, so the list shows one not reporting. */
const SPARE: Tracker = {
  id: '5b6c7d8e9f0a1b2c3d4e5f6071829304',
  nickname: 'Spare 1990',
  feed_id: FEED_ID,
};

export const TRACKERS: Tracker[] = [
  ...RUNS.map((run) => ({
    id: run.tracker,
    nickname: run.nickname,
    feed_id: FEED_ID,
  })),
  SPARE,
];

/** What `GET /trackers/{id}` answers, with a made-up device key. */
export const TRACKER_DETAILS: TrackerDetail[] = TRACKERS.map((tracker) => ({
  ...tracker,
  device_key: `demo-${tracker.nickname.toLowerCase().replace(' ', '-')}`,
}));

function seconds(time: string): number {
  const [h, m, s] = time.split(':').map(Number);
  return h * 3600 + m * 60 + s;
}

export const POSITIONS: VehiclePosition[] = RUNS.map((run, i) => {
  const raw = {
    lat: run.lat,
    lon: run.lon,
    trip_id: run.tripId,
    route_id: run.routeId,
    start_date: SERVICE_DATE.replaceAll('-', ''),
    current_stop_sequence: run.stopSequence,
    stop_id: run.stopId,
    current_status: 'STOPPED_AT',
    timestamp: NOW_S - 4 - i * 3,
  };
  return {
    key: run.tracker,
    trackerId: run.tracker,
    vehicleId: run.nickname,
    entityId: run.nickname,
    label: run.nickname,
    lat: run.lat,
    lon: run.lon,
    tripId: run.tripId,
    routeId: run.routeId,
    directionId: run.directionId,
    startDate: raw.start_date,
    currentStopSequence: run.stopSequence,
    stopId: run.stopId,
    currentStatus: 1,
    timestamp: raw.timestamp,
    raw,
  };
});

export const RULES: TrackerRule[] = RUNS.map((run, i) => ({
  id: i + 1,
  tracker_id: run.tracker,
  trip_id: run.tripId,
  monday: true,
  tuesday: true,
  wednesday: true,
  thursday: true,
  friday: true,
  saturday: false,
  sunday: false,
  start_date: '2026-09-29',
  end_date: null,
  start_time: seconds(run.startTime),
  end_time: seconds(run.endTime),
  exceptions: [],
}));

/** The rules expanded over `from`..`to`, weekdays only, as the API does. */
export function assignmentsBetween(from: string, to: string): Assignment[] {
  const out: Assignment[] = [];
  const end = Date.parse(`${to}T00:00:00Z`);
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= end; t += 86_400_000) {
    const day = new Date(t).getUTCDay();
    if (day === 0 || day === 6) {
      continue;
    }
    const date = new Date(t).toISOString().slice(0, 10);
    RULES.forEach((rule, i) => {
      out.push({
        rule_id: rule.id,
        tracker_id: rule.tracker_id,
        tracker_nickname: RUNS[i].nickname,
        trip_id: rule.trip_id,
        service_date: date,
        start_time: rule.start_time,
        end_time: rule.end_time,
      });
    });
  }
  return out;
}

export const ALERTS: Alert[] = [
  {
    id: 1,
    feed_id: FEED_ID,
    header_text: 'Route 39 detour at Copley',
    description_text:
      'Buses detour via Stuart St while Dartmouth St is closed for paving.',
    url: null,
    cause: 'CONSTRUCTION',
    effect: 'DETOUR',
    severity_level: 'WARNING',
    active_period_start: '2026-10-05T05:00:00Z',
    active_period_end: '2026-10-10T03:00:00Z',
    entity_count: 1,
  },
  {
    id: 2,
    feed_id: FEED_ID,
    header_text: 'Seaport Blvd stop moved',
    description_text: 'The Sleeper St stop is 50 m east, outside the hotel.',
    url: null,
    cause: 'MAINTENANCE',
    effect: 'STOP_MOVED',
    severity_level: 'INFO',
    active_period_start: '2026-10-01T04:00:00Z',
    active_period_end: null,
    entity_count: 1,
  },
];

export const MEMBERS: Members = {
  members: [
    {
      user_id: OWNER_ID,
      email: ME.email,
      display_name: ME.display_name,
      is_owner: true,
      added_by_user_id: null,
      created_at: '2026-09-29T13:00:00Z',
    },
    {
      user_id: 2,
      email: 'planning@example.org',
      display_name: 'Service planning',
      is_owner: false,
      added_by_user_id: OWNER_ID,
      created_at: '2026-09-30T09:20:00Z',
    },
  ],
  invites: [],
};

export const UPLOADS: GtfsUpload[] = [UPLOAD];
