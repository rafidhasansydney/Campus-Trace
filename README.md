# CampusTrace

CampusTrace helps students report, find, and recover belongings on campus. Administrators review ownership claims and record when an item goes back to its owner.

## Who does what

| User | What they can do |
| --- | --- |
| Visitor | Browse public Lost and Found reports by type and category. |
| Student | Post reports, manage their own reports, submit claims on found items, and check decisions and pickup instructions. |
| Administrator | Review private claim evidence, approve or reject claims, provide pickup instructions, and record completed returns. |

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

### Vercel

Import the repository only after reviewing the local app. The repository includes a candidate configuration for the Vercel PHP community runtime. Import **database/schema.sql** into a hosted MySQL database and set **DB_HOST**, **DB_PORT**, **DB_NAME**, **DB_USER**, and **DB_PASSWORD** in the Vercel project. If your provider requires a TLS CA file, set **DB_SSL_CA** to the CA path available to PHP. Check the deployed health endpoint and the complete return flow before sharing the URL.

## Submission documents

- [Project proposal](CampusTraceProjectProposal.pdf)
- [Technical document](docs/CampusTrace_Technical_Document.pdf)
- [User guide](docs/CampusTrace_User_Guide.pdf)
- [Code walkthrough](docs/CampusTrace_Code_Walkthrough.pdf)
