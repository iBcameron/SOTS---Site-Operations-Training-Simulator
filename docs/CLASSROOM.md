# Instructors and students (connected copy)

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

Students sign in at the `/live/` address with the Google account for that email. They land on **My Sites** and see only the sites they were added to.

## Taking students off a site

Under **Students & Access**, select **Remove** beside the student. They lose access to your sites only. If another instructor also added them, they keep that instructor's sites. Entries they made stay in the record.

## Workplace use

Setting `CLASSROOM = false` at the top of `server/Code.gs` restores the workplace rules: administrators have every site and the data sheet again, only they open sites, and facilitators can only work from devices a supervisor has approved.
