# Human-Services Applied Training Simulator (HATS) on Applied Learning for Person-Centered Support (ALPS)

**HATS** is the short name used in class; the full names are used wherever something is official. The names are working names and are not registered trademarks. It was previously called SOTS (Site Operations Training Simulator); the repository name and web address are unchanged, and backups, attempts and files saved under the old name still open.

**In one sentence:** HATS is a practice shift-documentation system for supportive and transitional housing, where students document a simulated shift the way front-line staff do.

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
| [docs/DESKTOP.md](docs/DESKTOP.md) | The Windows program: installing it, how its sign-in works, building and releasing it |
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
| `desktop/` | The Windows program: the class copy in its own window, with its own sign-in. See [docs/DESKTOP.md](docs/DESKTOP.md) |
| `tests/desktop/` | Tests for the program's sign-in hand-off: `node tests/desktop/signin.test.js` |
| `build.py` | Builds `dist/` from the above: `python build.py` |
| `dist/` | Build output, not committed: `dist/app/` (the published app), `HATS-Offline.html` (an emergency single-device copy) and `HATS-Shared.html` |
| `.github/workflows/pages.yml` | On every push to `main`: tests, builds and publishes `dist/app/` to GitHub Pages |
| `.github/workflows/desktop.yml` | When `desktop/` changes on `main`: builds the Windows installer and publishes it as a release |

## Making a change

1. Edit `src/` (and `server/Code.gs` if the server changes).
2. `python build.py` and `node tests/server/gastest.js server/Code.gs`, then open `dist/HATS-Offline.html` to try it.
3. Push to `main`. The workflow publishes the app if the tests pass.
4. If `server/Code.gs` changed: paste it into Apps Script and deploy a new version. If the app needs the new server, raise `SERVER_API` in `server/Code.gs` first, so managers see a reminder until it's deployed.

No participant or staff data is stored in this repository.

## Licence

© 2026 Cameron Human Services Technologies. All rights reserved.

Human-Services Applied Training Simulator (HATS) on Applied Learning for Person-Centered Support (ALPS), previously SOTS (Site Operations Training Simulator), is proprietary software. Anyone may use the published copy for personal learning and evaluation. Copying, modifying, hosting or using it in a course, program or workplace needs a written licence from the owner. See [LICENSE](LICENSE).

### Third-party material

The instructor guides cite published standards and textbooks. They are listed, with how each may be used, in `src/exercises/sources.json`, and credited in the app wherever they appear.

- Government standards and regulations are summarized in our own words and cited. No text is reproduced.
- Practice notes for the group home setting are adapted from *Supporting Individuals with Intellectual Disabilities & Mental Illness* by Sherri Melrose, Debra Dusome, John Simpson, Cheryl Crocker and Elizabeth Athens, used under a CC BY 4.0 International licence. Download for free from the B.C. Open Collection: http://opentextbc.ca/caregivers/. That material stays under its own licence.
- *Child Maltreatment: An Introductory Guide With Case Studies* (CC BY-NC-SA 4.0) is listed as recommended reading only. Its licence does not allow commercial use, so nothing from it is copied or adapted here. The build refuses adapted content from any source not marked as allowing it.
