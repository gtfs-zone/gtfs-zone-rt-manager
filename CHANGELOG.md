## v0.17.1 (2027-01-02)

### Fix

- **deps**: update gtfs-zone-web-common to v16.0.0

## v0.17.0 (2026-12-27)

### Feat

- move to the shared shell that links the published data

## v0.16.0 (2026-12-12)

### Feat

- **rt**: open trip modifications pages
- **trackers**: mark reporting trackers with the live dot

### Fix

- **deps**: update dependency gtfs-zone-web-common to v7.22.0

### Refactor

- **spec**: use web-common rt-spec and field labels

## v0.15.0 (2026-12-01)

### Feat

- **navigation**: load a linked or open trip before checking it
- **tree**: browse the shared object tree
- **route,stop**: adopt the shared route and stop tree pages

### Fix

- **deps**: update gtfs-zone-web-common to v7.23.1

## v0.14.1 (2026-11-25)

### Refactor

- adopt the shared realtime modules from gtfs-zone-web-common v7.9.0

### Perf

- **panel**: build the realtime index only on pages that read it

## v0.14.0 (2026-11-21)

### Feat

- **alerts**: only the alert rows scroll in the alerts modal
- **forms**: id combo lists every match, appending pages as its popup scrolls
- **search**: bump gtfs-zone-web-common to v6.4.0, grouped map search
- **feed**: load the schedule through the web-common v5.22.0 feed store

### Refactor

- **pages**: capped lists use the shared renderScrollbox

## v0.13.0 (2026-11-12)

### Feat

- **map**: label routes via gtfs-zone-web-common v5.21.0

## v0.12.0 (2026-11-09)

### Feat

- **i18n**: add German

## v0.11.0 (2026-11-08)

### Feat

- **help**: keep the guide's open page in the hash

## v0.10.0 (2026-11-05)

### Feat

- **alerts**: name route types from gtfs-zone-vocab

## v0.9.0 (2026-10-28)

### Feat

- link the GitHub repo from the navbar
- add the language toggle to the navbar
- translate the UI into French through t() and the fmt helpers

### Fix

- **deps**: upgrade packages with published security advisories

### Refactor

- drop the unused realtime poll interval constants
- use RtMapController from gtfs-zone-web-common
- use route, stop and alert pages and entity rows from gtfs-zone-web-common
- extend ValidatedFocusController from gtfs-zone-web-common
- extend RtPanel from gtfs-zone-web-common
- use breadcrumb helpers from gtfs-zone-web-common
- build schedule search entries with gtfs-zone-web-common
- extend FeedSessionBase from gtfs-zone-web-common
- use layer manager from gtfs-zone-web-common
- build page-state codec from gtfs-zone-web-common
- build calendar modal from gtfs-zone-web-common
- build help pages from gtfs-zone-web-common

## v0.8.2 (2026-10-02)

## v0.8.1 (2026-10-01)

## v0.8.0 (2026-10-01)

### Feat

- **search**: place search in the map search box
- **pages**: show predictions with the shared resolved event and tooltip

### Fix

- point check-alert-enums at the gtfs-zone-rt-api folder
- **vendor**: fail when a recorded SHA does not resolve

## v0.7.1 (2026-10-01)

### Fix

- link the About page to the renamed GitHub repo

## v0.7.0 (2026-10-01)

### BREAKING CHANGE

- needs an rt-api that accepts X-RT-Manager

### Feat

- send X-RT-Manager as the CSRF header

## v0.6.2 (2026-10-01)

## v0.6.1 (2026-10-01)

### Fix

- load the maplibre worker from a Vite-built URL

## v0.6.0 (2026-09-30)

### Feat

- **map**: bump interlocking to v3.5.0, fit route lines with the feed, pad fits below the map controls, cap max zoom

## v0.5.2 (2026-09-27)

### Fix

- **ui**: drop the help cursor from tooltip triggers

## v0.5.1 (2026-09-25)

### Fix

- **map**: make the focused-vehicle halo a top-level zoom interpolate

### Refactor

- build the shell on interlocking's shared modules

## v0.5.0 (2026-09-22)

### Feat

- point map clicks, follow and search at a fleet's single vehicle
- give each vehicle of a multi-vehicle tracker its own page

## v0.4.0 (2026-09-21)

### Feat

- stack every route direction instead of tabbing between them

### Refactor

- read the realtime half from interlocking
- move five modules into interlocking v2.1.0

## v0.3.1 (2026-09-16)

### Fix

- **css**: scan the interlocking package for Tailwind classes

## v0.3.0 (2026-09-16)

### Feat

- **account**: add sign-out, and drop the vite dev server
- **modals**: hash-route the alerts and help modals, and bind keyboard shortcuts

### Refactor

- consume the 35 shared modules from interlocking
- **map**: drop the route geometry toggle

## v0.2.0 (2026-09-14)

### Feat

- **map**: gate navigation camera moves behind an auto-zoom toggle
- **forms**: shared field markup and a real calendar input
- **navbar**: render the action row from a descriptor list
- **help**: replace the About modal with the shared help modal

### Refactor

- **navbar**: re-vendor the navbar action row through test-track
- **map**: re-sync the layer stack against the shared layer specs
- **map**: re-vendor the basemap control and go globe-only
- **forms**: explain a field in a tooltip, never in helper text

## v0.1.0 (2026-08-27)

### Feat

- **nav**: shared breadcrumb trail, three-state uploads, and the vendoring plan
- **calendar**: timeline-first tabs and coloring-book's scrolling month cell
- **routes**: say Unassigned out loud, with counts to back it up
- **assign**: ask Repeats: Once / Weekly instead of a forever/until radio
- **feed-source**: fetch schedules through cafe-car, same origin
- **feed-page**: drop source_kind from the UI, add link-schedule
- **pages**: the object pages become header, facts, children
- **assign**: the trip picker becomes a field on the rule form
- **forms**: fields render the way the editor renders one
- **ui**: the feed page becomes identity, children, facts
- **nav**: the shell, with sharing and alerts off the navbar
- **ui**: the calendar modal off the nav
- **ui**: assignments rebuilt on the timeline chart
- **ui**: the service view on the timeline chart
- **ui**: the timeline chart
- **ui**: the feed page becomes the feed, and lists become pages
- **ui**: one list-row vocabulary across every page
- **chrome**: move Reload onto the feed page and drop bulk tracker create
- **about**: vendor the About modal and add a header button
- **forms**: spec-driven labels and id combos
- **spec**: import the GTFS-realtime spec as typed data
- **managers**: the people page becomes Managers
- **panel**: one top-level feed page
- **feeds**: upload a schedule zip instead of linking one
- **dev**: the second local door, and boot straight into a feed
- **tracker**: list a tracker's assignments on its page
- **assignments**: the month calendar, the rule editor and the day agenda
- **map**: trackers on the map
- **events**: subscribe to the feed channel and show load status live
- **panel**: writes
- **panel**: the managed pages
- **panel**: the browse tree and the GTFS object pages
- **shell**: the feed switcher, hash state and a navigable app
- repo scaffold and the vendor spine

### Fix

- **pages**: stop the entity-row scrollboxes scrolling sideways
- **forms**: refuse bad feed names client-side and surface whole-object 422s
- **map**: navigate to the tracker id, not the vehicle key
- **forms**: draw a focus ring on the file drop zone

### Refactor

- **nav**: collapse the hierarchy to six page variants
- **vendor**: single upstream and an adopted tier

### Perf

- **bundle**: drop the GTFS-RT decoder, keep its types
