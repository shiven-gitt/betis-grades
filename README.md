# Beti's Grades

Grade cutoffs and class averages for BITS Pilani courses, by branch.

Live site: https://shiven-gitt.github.io/betis-grades/

- Enter a BITS ID or pick branches to see core courses and electives
- Browse humanities electives, or any department
- Sort by code, easiest A or average grade
- Drag through the marks to see the grade each one would have earned
- CGPA, semester by semester: a BITS ID fills in the courses of every semester (kept on your device)
- Calendar: classes, exams, holidays and clashes this semester, with a file for your phone's calendar

A static site with no build step: open `index.html` through any web server.

| File | What it does |
| --- | --- |
| `app.js` | Lists, sorting, search and the course sheet |
| `plan.js` | Which courses belong to which semester, and the SGPA and CGPA sums |
| `semester.js` | The CGPA screen |
| `calendar.js` | The calendar screen |
| `glass.js` | WebGL background light and glass grade letters |
| `bar.js` | The liquid glass tab bar |
| `intro.js` | The opening animation |
| `data.json` | Courses, averages and cutoffs |
| `more.json` | Names and credits of courses without grades here |
| `plan.json` | Semester-wise courses of every degree and dual pair at Pilani |
| `table.json` | This semester's timetable, exam slots and dates |
| `sw.js` | Offline copy, and a check for a newer release on every open |

## Data

Elective lists come from the [DVM timetable](https://timetable.bits-dvm.org). Semester plans come from the BITS Bulletin 2025-26 and the first-year registration packages, and the calendar from the tentative timetable of 23 December 2026. Past cutoffs don't predict this semester's.
