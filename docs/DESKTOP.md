# The Windows program

The Human-Services Applied-Training Simulator can be installed on a Windows computer as a program of its own. It is the class copy in its own window: the same sign-in account, the same sites, and the same sync to the class's Google Sheets. The browser copies stay as they are. The practice copy is still public and needs no account, and the class copy still works in a browser at its `/live/` address.

## For students

1. Download **HATS-Setup.exe** from the link your instructor gives you. It is also on the class copy's sign-in page.
2. Open the file. Windows may show a blue notice, **Windows protected your PC**, because the installer does not yet carry a paid publisher certificate. Choose **More info**, then **Run anyway**.
3. The program installs for your Windows account only, with no administrator password, and opens by itself. It adds **HATS** to the Start menu and the desktop.
4. Choose **Sign in with Google**. Your normal browser opens. Sign in there with the Google account your instructor added, then go back to the program. Google does not allow its sign-in inside a program's own window, which is why the browser is used for this one step.

After that:

- You stay signed in for 30 days on that computer. Then the program asks you to sign in again; nothing you entered is lost.
- It opens without an internet connection. Entries are kept on the computer and sync when the connection is back, as they do in the browser.
- New versions of the app arrive by themselves. You only download the installer again if your instructor says there is a new version of the program itself. The link is on **Help & Support**, under **This program**.
- The program opens full screen with no window frame. A slim title strip across the very top shows the program's name and the page you are on, with **Minimize** and **Close** at its right end. The strip stays above forms and dialogs. To use an ordinary window instead, open **Settings** and choose **In a window** under **Window**, or press F11; the choice is remembered. If a page ever opens without those two buttons, the program shows the ordinary window frame by itself after a few seconds, so there is always a way to close it. Alt+F4 also closes it.
- A status bar across the very bottom shows who is signed in and their role, the sync light, whether this is a connected class, the version, and the date and time (full screen covers the Windows clock). The menu and the page each scroll in their own space between the two strips.
- The program has no menu bar. **Settings** (colours, size, signing out), **Help & Support** and **Print this page** are at the bottom of the menu on the left, the same as in the browser. The usual hotkeys work: Ctrl+P prints, Ctrl+R loads the page again, Ctrl with + or − changes the size, Ctrl+0 goes back to standard size, and F11 switches between full screen and a window.
- To remove it: Windows **Settings → Apps → Installed apps → HATS → Uninstall**.

Requirements: Windows 10 or 11, 64-bit, and about 350 MB of disk space. A school computer that blocks installing programs needs the school's IT team to allow it, or use the browser copy instead.

## For instructors

- **The link to give students** is on **This site → Students & Access**, and on the sign-in page of the class copy. It always downloads the newest installer.
- **The server must be current.** The program needs server version 8 or later. Paste `server/Code.gs` into Apps Script and deploy a new version (see SETUP.md). Until then the program's sign-in says the server needs updating.
- **What students see.** In a class, students do not see the management pages: the occupancy census (Participants & Units), intakes, escalation records, the no-trespass list and the monthly safety audit. Instructors always see them. To show them to students at one site, tick **Let students open the management pages at this site** under **This site → Site Info**. This applies in the browser and in the program. It tidies the menu; it is not a lock, because students at a site still sync that site's records.
- **Ending someone's sign-in.** Program sign-ins are listed on the **Sessions** tab of the central sheet, one row per person and computer. Delete a row to sign that computer out within a minute. Removing the person from **Students & Access** stops their access at once, whatever the Sessions tab says.

## How sign-in works

1. The program listens on the computer itself (`127.0.0.1`, a free port) and makes a one-time code.
2. It opens the class copy in the normal browser with that port and code. The page asks Google for a sign-in that carries the code.
3. The page hands the sign-in to the program on that port. It travels in the part of the address after `#`, which browsers never send over the network.
4. The program checks the code, then asks the HATS server for a session of its own (`deskSession` in `server/Code.gs`). The server checks the Google sign-in the way it always does, and that the account is on the access list.
5. The session is a long random value. The program keeps it in Windows' protected storage, readable only by that Windows account. The server keeps only a fingerprint of it, on the Sessions tab, so the tab cannot be used to sign in. A session works only from the computer it was started on.

A session proves who is asking and nothing more. Every request still checks the access list and, at a workplace, the approved device. No password or client secret is in the program or in this repository.

The page in the program's window is treated as a web page. It runs in a sandbox, cannot read the computer's files, and can ask the program for only a few things: start a sign-in; read, save or clear its own session; read or set the size of text and buttons; read or set whether it fills the screen; and minimize or close the window. Links to anything else open in the normal browser.

## Building and releasing

| Path | What it is |
|---|---|
| `desktop/main.js` | The program: the window, the hotkeys, what the page may ask for |
| `desktop/signin.js` | The sign-in hand-off described above |
| `desktop/preload.js` | The calls the page may make |
| `desktop/offline.html` | Shown on a first run with no connection |
| `desktop/package.json` | Version, the class copy's address (`hats.appUrl`) and installer settings |
| `tests/desktop/signin.test.js` | Tests for the hand-off: `node tests/desktop/signin.test.js` |
| `.github/workflows/desktop.yml` | Builds the installer and publishes it as a GitHub Release when `desktop/` changes on `main` |

- **To publish a new version of the program:** raise `version` in `desktop/package.json` and push to `main`. The workflow builds `HATS-Setup.exe` and attaches it to a release named for that version. Pushing without raising the version replaces the installer on the existing release.
- **Before publishing, the workflow starts the packaged program** with `HATS.exe --self-check`, which exits with an error if the program cannot start. A build that fails this is not published.
- **To build it on your own computer:** in `desktop/`, run `npm install`, then `npm run dist`. The installer is written to `desktop/dist/HATS-Setup.exe`.
- **To try it without Google:** run `node tests/app/classmock.js`, serve the repository folder on port 8766, copy `dist/app/live/` to `dist/app/classtest/` with a `config.js` whose `apiUrl` is `http://127.0.0.1:8767/`, and start the program from `desktop/` with `HATS_DEV_URL=http://127.0.0.1:8766/dist/app/classtest/`. That setting is ignored by an installed program.

Changes to the app itself (`src/`) need no new installer. The program shows the published class copy, so it picks them up the same way a browser does.

## Limits to know about

- **The installer is not code-signed.** Windows shows the notice in step 2 until a publisher certificate is bought and added to the build. Budget for one before a paid rollout.
- **Windows only.** A Mac or Chromebook uses the browser copy, which can be installed from the browser's menu.
- **The download link depends on this repository being public.** If the repository is made private, GitHub stops serving the release to students. Host `HATS-Setup.exe` somewhere they can reach and change `programUrl` in `config/live.js` and `hats.downloadUrl` in `desktop/package.json`.
- **The class copy's address is built into the program.** If the app moves to a new address, change `hats.appUrl`, raise the version and have students install the new program.
