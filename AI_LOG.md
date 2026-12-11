# CampusTrace AI assistance log

ChatGPT helped me plan, implement, troubleshoot, and document CampusTrace. The requests below are paraphrased. They show the choices I made and how the project changed during development.

| Area | What I asked | What AI helped with | What I decided or changed, and why |
|---|---|---|---|
| Scope and proposal | Compare the project ideas and turn the campus lost-and-found idea into a clear proposal. | Compared the ideas and drafted the proposal and claim flow. | I chose a single-campus app with student and admin roles. I dropped Google sign-in, area filters and department filters to keep the project focused. |
| Accounts and navigation | Build the account pages and tidy up the layout on desktop and mobile. | Implemented the signup, login and profile flows, password hashing and session handling. Also worked on making the navigation consistent between pages. | I wanted email and password login. After reviewing the screens, I asked to use the CampusTrace logo for Home and reported that the signed-in menu briefly disappeared between pages. |
| Reports and claims | Let students post items with photos, browse by category and claim something they recognize. | Built the report forms, paging, filtering and claim submission. Helped work through what the finder, claimant and admin should each see. | I asked for category filtering so students could browse even if they did not know the exact item name. I kept the ownership answer private and chose to allow a direct claim from a Found post. |
| Review and handover | Show what happens after a student submits a claim. | Implemented admin review, the reservation and return states, and the in-app notifications. | I wanted the video to show both perspectives. A student sees the pickup instructions, and the admin records the return after the item is handed over. |
| Deployment and submission | Help me move the local app to a live URL and prepare the submission material. | Guided the TiDB and Vercel setup, checked the live API and added sample reports with item photos. Drafted the technical document, user guide, code walkthrough and recording script. | I created the cloud database, ran the schema in TiDB, configured the Vercel variables and deployed the app. I reviewed the live screens and asked to keep the report cards clean for the presentation. |

The course also asks for one feature built independently. This log does not record one as complete.
