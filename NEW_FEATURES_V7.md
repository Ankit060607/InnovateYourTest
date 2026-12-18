# V7: Paid plan works the same on every page

* Paid is checked live on every request. A student or staff member of a Paid college is Paid until the college plan ends. A self learner or a student of a free college must buy (payment window opens before anything is written).
* New page **My plan** (menu, all roles except platform admin): plan started on, last bought on, active until, time left, who paid (college or you), progress bar, renew button, plan history.
* Menu chip: "Paid · 12 days left", "Paid plan ended · Renew", "Free plan · See Paid".
* Reminder **5 days before the end** (change with PLAN_REMIND_DAYS in server/.env): popup, email to the college admin or the person, and a banner on every page for everyone in that college. One reminder per end date.
* When the plan ends: back to Free at once, owner gets a popup and mail ("Paid plan has ended"), Claude AI tests stop. Pressing Start with Claude AI selected opens the plan window again. Standard (free) tests keep working.
* Renewing before the end adds time after the current end date. Double clicks cannot add months twice.
* Admin grants and manual Paid are also saved in plan history.
