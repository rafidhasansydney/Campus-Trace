# CampusTrace

CampusTrace helps students report, find, and recover belongings on campus. Administrators review ownership claims and record when an item goes back to its owner.

## Who does what

| User | What they can do |
| --- | --- |
| Visitor | Browse public Lost and Found reports and search for an item. |
| Student | Post reports, manage their own reports, submit claims on found items, and check decisions and pickup instructions. |
| Administrator | Review private claim evidence, approve or reject claims, provide pickup instructions, and record completed returns. |

## How a return works

1. A finder posts the item, where it was found, and when. They can attach a photo and add a question only the owner is likely to answer.
2. A signed-in student submits a private claim. They can follow its status in My Claims.
3. An administrator reviews the answer. Approval reserves the item for that claimant and gives them access to pickup instructions.
4. After handover, the administrator marks the item as returned.

## Try the local preview

From the project root, start the preview:

~~~powershell
python -m http.server 9327 --bind 127.0.0.1 --directory public
~~~

| Screen | Local address |
| --- | --- |
| Login | [localhost:9327](http://127.0.0.1:9327/) |
| Create an account | [localhost:9327/signup.html](http://127.0.0.1:9327/signup.html) |
| Profile | [localhost:9327/profile.html](http://127.0.0.1:9327/profile.html) |

These screens are interactive frontend previews. Profile uses sample data and edits last only until the page is refreshed. Account creation, sign-in, and password updates will use the PHP and MySQL backend once it is connected.

[Project proposal](CampusTraceProjectProposal.pdf)
