# SOTS: Site Operations Training Simulator

**In one sentence:** SOTS is a practice shift-documentation system for supportive and transitional housing, where students document a simulated shift the way front-line staff do.

**In a paragraph:** Students record a shift from start to finish: shift notes with follow-ups, perimeter checks, participant sign-in and sign-out, room checks, incident reports, intakes and a handoff to the next shift. Instructors load a fictional site and its history as a scenario file, run events during class, and collect each student's work as one file. The published copy runs entirely in the browser. It needs no accounts, and nothing typed into it is sent anywhere.

**To see it with data:** open the app and select **Load the demo scenario**. This loads a fictional site, Harbour House, with residents, staff and three days of shift history.

**Fictional data only.** Never enter a real person's details, including from a placement.

The same code can also run as a shared, multi-device system with its own server (Google sign-in, roles, approved devices, an audit trail and a yearly archive). The guides below cover that setup. It is off unless `config/config.js` is filled in.

## Guides

| Guide | For |
|---|---|
| [docs/CLASSROOM.md](docs/CLASSROOM.md) | Instructors and students: roles, setting up a class, adding and removing students |
| [docs/SITE-SETUP.md](docs/SITE-SETUP.md) | Adding a site, a manager, staff or a device (about 30 minutes per site) |
| [docs/SETUP.md](docs/SETUP.md) | Setting it up from nothing, and how every part works |
| [docs/STORAGE.md](docs/STORAGE.md) | Options for moving off Google Sheets and Drive |

## Repository layout

| Path | What it is |
|---|---|
| `src/shell.html` | The page's markup, with placeholders for the styles and scripts |
| `src/styles.css` | All styles, including the light and dark colour themes |
| `src/js/` | The app's code, one file per section (`01-core.js` … `20-boot.js`), joined in order into one script |
| `server/Code.gs` | The server (Google Apps Script). Pasted into Apps Script; not run from here |
| `config/config.js` | Connection settings. Blank means simulator mode: everything stays in the browser |
| `assets/` | The wordmark and the app icons |
| `tests/server/` | Server tests run against a mock of Google's services: `node tests/server/gastest.js server/Code.gs` |
| `tests/app/check.js` | Checks a built app parses and has every file it needs |
| `build.py` | Builds `dist/` from the above: `python build.py` |
| `dist/` | Build output, not committed: `dist/app/` (the published app), `SOTS-Offline.html` (an emergency single-device copy) and `SOTS-Shared.html` |
| `.github/workflows/pages.yml` | On every push to `main`: tests, builds and publishes `dist/app/` to GitHub Pages |

## Making a change

1. Edit `src/` (and `server/Code.gs` if the server changes).
2. `python build.py` and `node tests/server/gastest.js server/Code.gs`, then open `dist/SOTS-Offline.html` to try it.
3. Push to `main`. The workflow publishes the app if the tests pass.
4. If `server/Code.gs` changed: paste it into Apps Script and deploy a new version. If the app needs the new server, raise `SERVER_API` in `server/Code.gs` first, so managers see a reminder until it's deployed.

No participant or staff data is stored in this repository.

## Licence

© 2026 Cameron Human Services Technologies. All rights reserved.

SOTS is proprietary software. Anyone may use the published copy for personal learning and evaluation. Copying, modifying, hosting or using it in a course, program or workplace needs a written licence from the owner. See [LICENSE](LICENSE).
