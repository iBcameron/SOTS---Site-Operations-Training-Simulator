# Instructors and students (connected copy)

The classroom instruction is **Open HATS**: students open the class address, sign in, and choose **Exercises**. (The full name is Human-Services Applied Training Simulator (HATS) on Applied Learning for Person-Centered Support (ALPS). It was previously called SOTS; the address has not changed.)

This applies to the connected copy at `/live/`, where people sign in with Google and records are saved to the server. The simulator at the main address has no accounts.

## Roles

| Role | Can do |
|---|---|
| **Developer** | Everything, on every site, plus the background files (the data sheet and the Drive folders). Adds instructors. The owner of the data sheet is always the developer. |
| **Instructor** | Opens new sites, changes their own sites (setting, wording, forms, units, staff, residents), and adds or removes students on those sites. Cannot see or change another instructor's sites, and has no access to the background files. |
| **Supervisor** | A student who can also review incident reports and approve requests. Useful for a "shift lead" exercise. |
| **Student** | Makes and edits entries on the sites they have been given. |
| **Viewer** | Reads only. |

On the Access tab of the data sheet, Instructor is stored as `Administrator` and Student as `Facilitator`. Either word works if you type it there by hand. Rows saved as `Manager` before this change still work as instructors.

## Adding an instructor (developer)

1. Open **This site → Students & Access**.
2. Enter their email, choose **Instructor**, tick the sites they should start with, and select **Add to these sites**.

An instructor needs at least one site to start with. After that, every site they open is added to their own access automatically.

## Setting up a class (instructor)

1. **Open a site** under **Reference → Sites & Export → Open a new site**.
2. **Shape it for the lesson** under **This site → Site Info**: choose the service setting, change the wording, and untick the forms the lesson doesn't use.
3. **Add residents, units and staff** under **This site**.
4. **Add the students** under **This site → Students & Access**. Paste the class list of email addresses, tick the site, and select **Add to these sites**.

Students sign in at the `/live/` address with the Google account for that email. They land on **My Sites** and see only the sites they were added to. On a Windows computer they can install the program instead and sign in with the same account; the download link is on **Students & Access** and on the sign-in page. See [DESKTOP.md](DESKTOP.md).

## Exercises for a class

The class copy has the same 55 exercises as the practice copy. Here an instructor assigns them, follows the class while it works, and marks what is handed in.

**How it stays separate.** When a student starts an exercise, the app reloads as a practice site kept in that student's browser. A banner says so. Nothing written in an exercise is added to the class site's records. What the server keeps is the assignment, one progress line per attempt, the handed-in submission and your mark, on the site's **Exercise Work** tab.

### Assign (instructor)

1. Open **Exercises**. Select **Assign an exercise** on your class and pick the exercise from the list. (Each exercise in the pack also has its own **Assign to a class** button.)
2. Choose the site (the class), how events arrive, and optionally a due date and a note.

| How events arrive | What it means |
|---|---|
| On a timer | Each student's events arrive at set minutes after they start. |
| No time limit | Each student presses **Next event** when ready. |
| I release each event for the whole class | You press **Release** in the class view. Every student gets the event within about 20 seconds. |

Students on that site see it under **Assigned to you** on their Exercises page.

### Follow the class (instructor)

Open the assignment from your class on the Exercises page. The button reads **Run the class** when you release the events, **Mark hand-ins** when work is waiting, and **Open the class view** otherwise. Attempts are grouped by where they stand: in progress, handed in, marked, and returned. It refreshes by itself every 15 seconds. **Close the assignment** stops new attempts; anyone already working can still hand in.

### Mark and return (instructor)

1. In the class view, select **Mark** beside a handed-in attempt. You see the timeline, what the student wrote, what to look for, and the rubric.
2. **Save, do not return yet** keeps the mark private. **Return to the learner** lets the student see the score, your comments and your feedback, and **Return, then mark the next** moves straight to the next hand-in. Marks you saved without returning can be returned together from the class view.
3. **Download marks (CSV)** gives one row per attempt for your gradebook.

A student can replace a hand-in until you return the mark. After that the attempt is locked.

### What students see

- Their own assignments and attempts only. Never another student's work.
- Not the management pages: the occupancy census (Participants & Units), intakes, escalation records, the no-trespass list and the monthly safety audit. Tick **Let students open the management pages at this site** under **This site → Site Info** to show them at one site. The counts on the Today page stay visible either way.
- A mark only after you return it.
- No instructor guide, no "what to look for" notes and no scoring examples. (These are hidden in the class copy's screens. They are not secret: the same notes are in the public practice copy.)
- **Start practice** on any exercise, under **Practise on your own**, makes an attempt that stays on their device and is not sent to you.

If a hand-in fails because there is no connection or the sign-in expired, the student's work stays on their device with a **Send again** button, and they can save the submission file as a fallback.

### Before first use

The server needs its latest version: paste `server/Code.gs` into Apps Script and deploy a new version (see SETUP.md). Until then the Exercises page says class exercises are not switched on.

### Trying it on your own computer

`node tests/app/classmock.js` runs the real server code against an in-memory stand-in for Google, with fake accounts. See the comment at the top of that file.

## Taking students off a site

Under **Students & Access**, select **Remove** beside the student. They lose access to your sites only. If another instructor also added them, they keep that instructor's sites. Entries they made stay in the record.

## Workplace use

Setting `CLASSROOM = false` at the top of `server/Code.gs` restores the workplace rules: administrators have every site and the data sheet again, only they open sites, and facilitators can only work from devices a supervisor has approved.
