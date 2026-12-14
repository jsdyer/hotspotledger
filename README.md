# Hotspot Ledger

Compare public eBird reports at two selected Canadian hotspots. Open [Hotspot Ledger](https://coolcode.ca/hotspotledger/).

<!-- coolcode:guide -->
Start with Iona Beach and Hartlen Point, or choose another pair. Select Reported at both to find birds the two places share. Change the window to seven days and open a checklist to see when someone last reported the species there. The page address remembers your two published hotspots.
Choose Only birds with recordings, then Hear this species to compare sounds in Dawn Chorus.
<!-- /coolcode:guide -->

[Try the Common Loon](https://coolcode.ca/hotspotledger/?bird=Gavia+immer#ledger-title). A published species link uses the first two reporting sites where possible, or honours the selected public pair (`a`, `b`). Recent reports change. Clear the search if no match remains.

The optional audio filter matches scientific names against the small same-origin [Dawn Chorus index](https://coolcode.ca/dawnchorus/data/species.json), built from its saved xeno-canto collection. The link carries the published scientific name and hotspot keys. Local imports disable this feature. When the index is unavailable the ledger still works. No audio is loaded here. Each recording has its own date, location, recordist and licence independent of the eBird report.

Choose one public site per side. The daily collection covers one site in each province and territory. A quiet site can have zero returned reports. Older files retain their original two locations. A CSV saves only the displayed rows and identifies both locations, while a JSON download keeps all sites in the capture. Legacy CSV files refer to the original Iona and Hartlen pair.

## Source and interpretation

- [eBird API 2.0 documentation](https://documenter.getpostman.com/view/664302/S1ENwy59), [official data-download guidance](https://support.ebird.org/en/support/solutions/articles/48000838205-download-ebird-data), [hotspot guidance](https://support.ebird.org/en/support/solutions/articles/48001009443).
- The collector resolves the named hotspots from official regional hotspot lists using a reviewed ID, a name check and geographic bounds. Ambiguous results stop collection. It saves the returned exact names and location IDs. Iona Beach resolves to the verified leaf hotspot **Iona Island beach (L386761)**. The broader **Iona Island (General), L261851** is a parent group whose recent response includes North Jetty, South Jetty, Outer Pond and beach reports; it is deliberately not selected. The comparison covers the beach leaf, not all Iona Island. Its exact current source name and ID appear beneath the card.
- For each exact location, recent observations use `data/obs/{locId}/recent?back=30&cat=species&maxResults=10000&includeProvisional=false&sort=date`. For notable observations the collector uses the smaller reporting area supplied by eBird where available, otherwise the province or territory. It queries the regional `data/obs/{regionCode}/recent/notable?back=30&maxResults=10000&detail=simple&hotspot=true` feed, filtered to the exact hotspot's `locId`.
- Recent observations are the latest report per species, not all checklists. Counts are individual checklist counts and are never summed across reports or snapshots. The notable badge indicates membership in eBird's separate notable feed for the same site/window; it can concern a different checklist than the latest displayed observation. It does not establish a locally rare species or review approval. Notable flags always refer to the full 30-day source capture, including when the visible recent-report window is shortened.
- The source returns only public permitted records. Restricted/sensitive species and missing or uneven reporting limit coverage. Local checklist times are displayed as supplied, while captures use UTC. The full 30-day view uses the API's source window without applying a second cutoff to local checklist dates. A 7-day or 14-day filter means that many calendar dates ending on the saved capture's UTC date; local date boundaries can differ from the original API rolling window.
- Example: a species returned at Iona but not Hartlen is **only in Iona's recent feed**, not absent from Nova Scotia. A count of 12 means 12 on that displayed checklist, not 12 birds across the period.
- Seasonal and lifetime totals are intentionally not inferred; follow the direct eBird hotspot links for eBird's historical/seasonal products.

## Credential, collection, snapshots

Set repository **Actions secret `EBIRD_API_KEY`**. A personal eBird account/API key is required. Keys are read only as environment variables by Python; never paste one into the website or commit one. They are sent in the `X-eBirdApiToken` request header, not in URLs or saved source metadata.

```sh
python3 scripts/collect.py  # EBIRD_API_KEY supplied in environment
python3 scripts/build.py    # offline, uses saved data only
```

The daily workflow runs at **10:23 UTC** (`23 10 * * *`). It collects on schedules/manual dispatch and on a main push when the saved locations need updating. Pull requests never use the key. If the first run has no key, it may publish only the explicit awaiting-source state and local file workflow. A missing key after a successful capture fails the refresh and preserves the last deployment; an invalid key or any source error also fails. Six bounded requests per capture, at least 1.1 seconds apart; no numeric public quota was verified in the primary documentation. HTTP 429 honors a numeric Retry-After up to 60 seconds; larger waits abort until a later run. Requests have 45-second timeouts, at most three attempts, and an 8 MB response cap. An observation response reaching the 10,000-row cap fails rather than silently truncating coverage. Failed collection/tests/build prevent deployment and preserve the last published capture.

`data/current.json` contains derived species comparisons, exact hotspot metadata, endpoint URLs, response hashes, and captured time. Original API responses, observer identities and media are not persisted. `archive/*.json` stores immutable derived snapshots; `data/history.json` lists their SHA-256 hashes; `data/index.json` provides small coverage/freshness metadata for the CoolCode hub. Overlapping snapshots must not be added together as new sightings. The default empty state is explicitly `awaiting_source` and contains no invented records. An empty but successful source feed is valid and different from unavailable data.

GitHub schedules may be delayed and may stop for inactive public repositories. Check the displayed capture date. The site flags captures older than two days.

## Local files and privacy

JSON snapshots and derived CSV exports can be opened locally (maximum 5 MB, 2,000 species). Files remain in tab memory and are never uploaded or retained. Untrusted names render as text; checklist links must use the eBird checklist domain/path. Local files are explicitly labelled as unverified local provenance. Exports retain source attribution and the applicable data terms. No API requests occur in the browser. The only routine external script is CoolCode's aggregate visit counter; eBird pages open when their links are selected. No media are downloaded or redistributed.

## Attribution and reuse

Derived from **eBird.org, Cornell Lab of Ornithology, and its contributors**. This independent project is not endorsed by Cornell; no Cornell/eBird logos are used. All derived datasets, including CSV exports and archives, remain subject to the [eBird Data Access Terms of Use](https://www.birds.cornell.edu/home/ebird-data-access-terms-of-use/) and [eBird API Terms of Use](https://www.birds.cornell.edu/home/ebird-api-terms-of-use/). Noncommercial research and education only; commercial use requires Cornell's written permission. Do not redistribute original API-format data. The data terms require an electronic copy of published products to be supplied to eBird; the publisher should send the public product link through the contact specified in those terms. The app does not send messages on your behalf. Media licensing is separate; this app uses no eBird images, audio or video.

## Development and verification

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

CI installs Playwright solely for acceptance tests at the project subpath, covering JSON/CSV import, filters, safe rendering, downloads, restore, and mobile layout. Browser fixtures are explicitly synthetic test inputs; they are not part of the published dataset. Build code is Python standard library; the app uses no runtime dependencies. Builds use content-hashed filenames for the app, its model dependency, and the stylesheet, so refreshed HTML loads matching asset versions even when a browser has cached the previous release. All asset references remain relative to the project path. Do not commit `dist/` or set a CNAME.

### Notable feed scope

The recent-species feed is requested for the exact hotspot and mismatched locations fail validation. The notable feed is requested for its province (`CA-BC` or `CA-NS`, hotspot-only, at most 10,000 rows) and explicitly filtered by exact `locId`. Source provenance records received, retained and excluded-other-location counts. A nearby or regional notable report never labels a species notable at Iona or Hartlen. The regional feed can omit other notable reports, so an unflagged species is not a claim of ordinary status.

The first authenticated provider check confirmed the Iona parent-group response contains distinct public member hotspots. The resolver now requires the exact beach name in the current official regional index. A renamed, missing or ambiguous beach fails collection for review rather than falling back to the broader parent.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

The separate schedule guard remains a mitigation, not a scheduling guarantee. The independent [CoolCode refresh watchdog](https://github.com/jsdyer/jsdyer.github.io/blob/main/services/refresh-watchdog/README.md) is maintained in GitHub and uses the generated workflow and freshness registry; do not maintain another target list here. Using it requires installation on a Linux server and GitHub credentials with access to this repository. A generated target does not prove that a private server has adopted it; verify the installed service's report. The guard does not collect data, create dummy commits or change source/check timestamps. Successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->
