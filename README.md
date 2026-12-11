<h1 align="center">CampusTrace</h1>
<p align="center">A campus lost-and-found app with private ownership checks and recorded handovers.</p>
<p align="center">
  <a href="https://campus-trace-mauve.vercel.app"><strong>Open the live app</strong></a>
  &nbsp;·&nbsp; <a href="#submission-documents">Submission documents</a>
  &nbsp;·&nbsp; <a href="#run-campustrace-locally">Local setup</a>
</p>

![CampusTrace campus illustration](public/assets/campus-workspace.webp)

## What you can do

| User | What they can do |
| --- | --- |
| Visitor | Browse public Lost and Found reports by type and category. |
| Student | Post reports, manage their own reports, submit claims on found items, and check decisions and pickup instructions. |
| Administrator | Review private claim evidence, approve or reject claims, provide pickup instructions, and record completed returns. |

Reports are paginated and filterable by type and category. Students can attach photos to reports and receive in-app updates when a claim is reviewed or an item is returned. The admin review page summarizes pending claims, pickups and returns.

**Stack** · HTML, Bootstrap, CSS and JavaScript Fetch on the frontend · PHP and PDO on the backend · MySQL or MariaDB locally · Vercel and MySQL-compatible TiDB Cloud for the live deployment.

## How a return works

1. A finder posts the item, where it was found, and when. They can attach a photo and add a question only the owner is likely to answer.
2. Anyone can browse found items. The owner logs in from the matching report and submits a private claim directly. They only need to post a lost report if the item is not listed yet and they want to leave a notice.
3. An administrator reviews the answer. Approval reserves the item for that claimant and gives them access to pickup instructions.
4. After handover, the administrator marks the item as returned.

## Run CampusTrace locally

CampusTrace uses PHP 8.1 or newer with PDO MySQL and Fileinfo, plus a MySQL or MariaDB database. On Windows, XAMPP provides PHP and MariaDB. Start **MySQL** from the XAMPP Control Panel, then use PowerShell from this project folder.

~~~powershell
$dbClient = 'C:\xampp\mysql\bin\mysql.exe'
$php = 'C:\xampp\php\php.exe'
& $dbClient -u root -e "CREATE DATABASE IF NOT EXISTS campus_trace CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
& $dbClient -u root campus_trace -e "source database/schema.sql"
& $php -d display_errors=0 -S 127.0.0.1:9328 -t public router.php
~~~

Open [CampusTrace](http://127.0.0.1:9328/) to browse. Use [Log in](http://127.0.0.1:9328/login.html) to post or claim, and check that the [database health endpoint](http://127.0.0.1:9328/api/index.php?action=health) returns **{"ok":true}**. The setup commands use the default local XAMPP database account. If it has a password, add the client's **-p** option and set **DB_PASSWORD** in the same PowerShell session before starting PHP. Other connection settings are **DB_HOST**, **DB_PORT**, **DB_NAME**, and **DB_USER**.

New signups are students. To provision your own demo admin, create its account through Signup, then run the following against the local database with your own demo address. Use a separate PowerShell window if PHP is running in the first one.

~~~powershell
& 'C:\xampp\mysql\bin\mysql.exe' -u root campus_trace -e "UPDATE users SET role = 'admin' WHERE email = 'your-admin@example.com';"
~~~

### Walk through a return

1. Sign in as a student and create a Found report with a proof question and expected answer. A JPG, PNG, or WebP image up to 2 MB is optional.
2. Sign in as a different student, open the item from Browse, and submit a private answer. Check **My claims** for its status.
3. Sign in as the administrator, review the claim, and add pickup instructions when approving.
4. Check the student's notifications, then record the handover with **Mark returned** from the admin queue.

### Load sample reports

To populate the local Browse page with fictional Lost and Found examples, run the seeder after importing the schema.

~~~powershell
& 'C:\xampp\php\php.exe' -d extension=gd database/seed-demo.php
~~~

Run it with the same database settings as the local app. The command fills in any missing sample photos and skips reports it has already added. To try an ownership claim, find **Black Android phone** and enter **A blue star sticker**.

### Frontend-only preview

If PHP and MySQL are unavailable, run:

~~~powershell
python -m http.server 9327 --bind 127.0.0.1 --directory public
~~~

The preview includes sample [reports](http://127.0.0.1:9327/reports.html) and a sample [profile](http://127.0.0.1:9327/profile.html).

## Live deployment

The production site runs on Vercel with a TiDB Cloud database. The [public health endpoint](https://campus-trace-mauve.vercel.app/api/index.php?action=health) checks the database connection. [Open CampusTrace](https://campus-trace-mauve.vercel.app)

To deploy your own instance, import [the schema](database/schema.sql) into your hosted database and set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `DB_PASSWORD` in Vercel. Set `DB_SSL_CA` to a CA file available to the PHP runtime when certificate verification requires it. [Vercel configuration](vercel.json)

## Submission documents

| Document | Contents |
| --- | --- |
| [Project proposal](CampusTraceProjectProposal.pdf) | Problem, audience, scope and feature list |
| [Technical document](docs/CampusTrace_Technical_Document.pdf) | ER diagram, table definitions and setup |
| [User guide](docs/CampusTrace_User_Guide.pdf) | Screenshots and steps for students and admins |
| [Code walkthrough](docs/CampusTrace_Code_Walkthrough.pdf) | Key files, design decisions and a bug fix |
| [AI assistance log](AI_LOG.md) | Project decisions and the use of AI during development |
