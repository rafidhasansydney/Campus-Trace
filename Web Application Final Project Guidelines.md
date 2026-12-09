# **Web App Final Project**

## **What you'll build**

A small, working web app that does something useful, like a simpler version of Google Classroom or a to-do app.

* **Frontend** (what users see): HTML, CSS, JavaScript  
* **Backend** (behind the scenes): PHP (OOP) handles the logic, MySQL stores the data

Use the framework provided in class if you can.

## **Key goals**

* Build a **complete, working** app from start to finish  
* Practise everything you learned: PHP OOP, MySQL, HTML, CSS, and JavaScript with Fetch (Ajax)  
* Make something good enough to show in your **portfolio**  
* **SOLVE A REAL-WORLD PROBLEM** 

## **AI rules**

AI tools (ChatGPT, Claude, Copilot, Cursor) are allowed, but **you are responsible for every line**. "The AI wrote it" is not an answer.

1. **Keep an `AI_LOG.md`** in your repo. For each big feature, write the prompt, what the AI gave you, and what you changed and why.  
    *Example: "Login form. Asked Claude for a PHP login. It used md5; I switched to password\_hash() because md5 is not safe."*  
2. **Build at least one feature without AI** and name it in the log. You'll be asked to change it live.

## **Must-haves**

**Frontend**

* Bootstrap or Tailwind, responsive on phone and desktop  
* Form checks before submit (e.g. "Email can't be empty")  
* Signup and login forms  
* Some pages only for logged-in users

**Backend**

* **PHP for all logic:** forms, sessions, requests  
* **MySQL (or SQLite)** for all data  
* **Login/logout with hashed passwords:** `password_hash()` and `password_verify()`  
* **Permissions:** e.g. only admins can delete  
* **Friendly errors:** "Something went wrong, try again", not a crash  
* **CRUD:** create, read, update and delete your main data

**Database**

* At least **3–4 tables**: `users` plus 2–3 of your own  
* Plan the tables before coding, and draw a diagram (free at dbdiagram.io)

**Must-have features (all 3\)**

* **Search or filter** on your main list (e.g. search tasks by title, filter by category)  
* **Pagination** on long lists (e.g. 10 items per page)  
* **At least one Fetch (Ajax) action** with a loading indicator (e.g. delete a task or like a post without reloading the page)

**Required pages:** Home, Signup, Login, Profile (edit info and change password), 404, plus your app's own pages.

## **Project ideas**

Each idea has a real user and a rule to code, not just a list of records.

| Idea | Theme | Tables |
| ----- | ----- | ----- |
| **Campus lost & found** | Post found items with a photo; owners claim with a proof question; an admin approves the hand-over | users, items, claims, categories |
| **Tutor booking** | Tutors set weekly slots; students book; no double-booking; reviews after the session | users, subjects, slots, bookings, reviews |
| **Shared expense splitter** | Groups add expenses; the app shows who owes whom; mark debts settled | users, groups, members, expenses, settlements |
| **Community event ticketing** | Limited seats, waitlist when full, QR-code ticket, check-in page for organisers | users, events, tickets, checkins |
| **Recipe planner \+ shopping list** | Pick recipes for the week; ingredients merge into one shopping list | users, recipes, ingredients, meal\_plans, list\_items |
| **Small shop inventory & sales** | Record sales, stock drops automatically, low-stock alerts, monthly profit chart | users, products, sales, sale\_items, suppliers |
| **Study group finder** | Create groups by course and time; join requests; group chat posted with Fetch | users, courses, groups, members, messages |
| **Clinic or salon queue** | Walk-in token numbers, live "now serving" screen, staff marks done | users, services, tokens, staff |
| **Book swap** | List books you own, request swaps, both users confirm, swap history | users, books, swap\_requests, swaps |
| **Quiz battle** | Teacher makes timed quizzes; students play; live leaderboard via Fetch | users, quizzes, questions, attempts, answers |

**Your own idea?** Welcome, if it has 4+ related tables, at least one real rule (e.g. no double-booking, a seat limit, stock going down) and a clear user.

## **Advanced features (pick at least 3\)**

* **File upload** with type and size checks (e.g. profile photo, recipe image)  
* **Admin dashboard** with simple stats (e.g. total users, posts this week)  
* **Charts** with Chart.js (e.g. spending per month, quiz scores over time)  
* **Export** data to CSV or PDF (e.g. download your expenses)  
* **Password reset** with a one-time token  
* **Notifications or reminders** (e.g. "Your book is due tomorrow")  
* **Dark mode** saved per user  
* **More roles** than user/admin (e.g. teacher and student)  
* **Security extras:** CSRF tokens on forms, login attempt limits  
* **A small JSON API** that your Fetch calls use (e.g. `api/tasks.php`)

Name the ones you built in your proposal and user guide.

## **Documents to submit**

1. **Proposal (1–2 pages):** what problem it solves, who it's for, the feature list, and what makes it interesting.  
2. **Technical doc (2–3 pages):** every table and column, the ER diagram, and setup steps someone else can follow.  
    *Example: 1\. Create database notes\_app. 2\. Import sql/schema.sql. 3\. Put your DB login in config/database.php. 4\. Open the folder in your browser.*  
3. **User guide (1–2 pages):** a screenshot of each main page and what you can do there.  
    *Example: "Dashboard: your notes by subject. Click Add Note to create one; click a title to edit it."*  
4. **Code walkthrough (2–4 pages):**  
   * screenshots of 3+ key files, with file names visible, and what each one does;  
   * 2 design decisions and why you made them;  
   * 1 real bug you hit and how you fixed it.

## **Grading**

| What | Weight | What's checked |
| ----- | ----- | ----- |
| Technical quality | 50% | It works, clean code, hashed passwords, safe SQL, errors handled |
| Design & usability | 20% | Looks good, works on mobile, easy to use, loading states, pagination |
| Documentation | 10% | Someone else can set it up and use it |
| Project management | 10% | Regular Git commits with clear messages |
| Idea & creativity | 10% | Useful, goes beyond the minimum |

## **Tips**

* **Start early.** Set small weekly goals.  
* **Commit often:** 20+ commits with clear messages like "Add login form" or "Fix dashboard query". Not one big upload at the end.  
* **Never store plain-text passwords.** Use `password_hash()`.  
* **Always use prepared statements**, never user input inside SQL. Write `prepare("SELECT * FROM users WHERE email = ?")`, then pass the email to `execute()`.  
* **Test on mobile:** shrink the browser or use dev tools.  
* **Ask for help early.**  
* **Keep it simple first.** A small app that works beats a big one that's broken.

