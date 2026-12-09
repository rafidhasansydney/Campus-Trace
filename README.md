# CampusTrace

Campus Lost & Found System

## Project status

The project topic and initial scope have been selected. The proposal is ready for review. Application development has not started.

## Purpose

CampusTrace will help students report lost or found belongings, search campus reports, and recover items through an administrator-reviewed ownership claim. The first release will serve one campus.

The [project proposal](CampusTraceProjectProposal.pdf) and [course requirements](Web%20Application%20Final%20Project%20Guidelines.md) are included in this folder.

## Users and permissions

| User | Planned capabilities |
| --- | --- |
| Visitor | View the home page, browse reports, and use public search and filters. |
| Student account | Submit lost or found reports, manage eligible personal reports, claim found items, track personal claims, read notifications, and update profile details and password. |
| Administrator | Review reports and private claim evidence, approve or reject claims, record completed handovers, manage categories, moderate reports, and view summary statistics. |

Visitor access is not a separate account role. Public signup creates a Student account. Administrator access will be assigned separately.

## Main sections

| Section | Planned functions |
| --- | --- |
| Home and Listings | Recent reports, text search, category/location/status filters, and pagination. |
| Report an Item | Lost or found report with title, description, category, location, date, and optional photo. A found report also includes a private verification question and expected identifying details for administrator review. |
| Item Details and Claims | Public item details and an ownership claim form for found items. Verification questions are shown when making a claim; expected answers and submitted evidence remain private. |
| My Reports | View personal reports, edit or delete eligible open reports, and close resolved lost reports. |
| My Claims | Track pending, approved, rejected, or withdrawn claims. |
| Notifications | Read updates about claim decisions and completed returns. |
| Admin Dashboard | Review reports and claims, record returns, manage categories, and view counts. |
| Account Pages | Signup, login, logout, and profile editing with password change. A custom 404 page handles missing pages. |

## Core rules

1. Only the author can edit an eligible personal report. Administrators can moderate inappropriate reports.
2. Claim answers and expected identifying details are visible only to the administrator and the relevant submitting account where appropriate. They are never included in public listings or public API responses.
3. A student cannot claim an item they reported as found, or submit another pending claim for the same item.
4. Only one claim can be approved per found item. An administrator verifies the evidence manually; the system does not automatically decide ownership.
5. Approval reserves an item for the accepted claimant. The administrator records its physical return separately. Returned or closed reports accept no new claims.
6. Reports with claim activity or handover history are retained. Students can delete only open reports with no claim activity. Administrators can archive records when history must be preserved.
7. Cancelling an approved claim is an administrator action. The item can reopen only after that approval is cancelled, with its decision history retained.

## Required and selected features

- Responsive phone and desktop pages using Bootstrap.
- PHP OOP for application logic and MySQL for stored data.
- Session-based login and logout, protected pages, hashed passwords, and profile password changes.
- Client-side and server-side form validation, prepared SQL statements, and friendly error messages.
- Create, read, update, and delete operations on eligible item reports.
- Search and filters, pagination, and at least one Fetch action with loading feedback. Claim submission is the planned Fetch action.
- Five planned data areas: users, items, categories, claims, and notifications. Tables, columns, and the ER diagram will be designed before implementation.

The three selected advanced features are:

1. Image upload with file type and size validation. Initial limits: JPG or PNG, up to 2 MB per report.
2. An administrator dashboard with total reports, open found items, pending claims, and completed returns.
3. In-app notifications for claim decisions and completed returns.

## Outside the first release

Payments, delivery or courier booking, live chat, GPS tracking, automated image matching, external university account integration, email/SMS alerts, and multiple-campus management are outside the initial scope. Forgotten-password recovery is also outside this release; signed-in users can change their password from Profile.

## Development sequence

1. Review the proposal and confirm any course-framework requirements before choosing the application skeleton.
2. Plan the database tables and ER diagram, screen layouts, and state transitions.
3. Build authentication, profile management, and permissions.
4. Build reports, images, search, filters, and pagination.
5. Build ownership claims, administrator decisions, return records, and notifications.
6. Check permissions, duplicate claims, return restrictions, invalid uploads, form errors, and mobile layouts.
7. Complete the technical document, screenshot-based user guide, and code walkthrough using the actual completed application.

## Course records

- Maintain `AI_LOG.md` honestly as work progresses. Do not describe planned work as implemented.
- Reserve at least one complete feature for independent implementation without AI. Its selection and completion are still pending.
- Keep regular Git commits with meaningful messages. The course recommends more than 20 commits across development.
- The final technical document must include every table and column, an ER diagram, and reproducible setup steps.
- The user guide must include screenshots of the main pages.
- The code walkthrough must cover at least three key files, two design decisions, and one real bug and its actual fix.
- No repository has been initialized or pushed as part of proposal preparation.
