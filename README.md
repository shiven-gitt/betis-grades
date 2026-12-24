# Beti's Grades

Grade cutoffs and class averages for BITS Pilani courses, by branch.

Live site: https://shiven-gitt.github.io/betis-grades/

- Enter a BITS ID or pick branches to see core courses and electives
- Browse humanities electives, or any department
- Sort by code, easiest A or average grade
- Drag through the marks to see the grade each one would have earned
- Work out this semester's SGPA and CGPA from the grades you expect (kept on your device)

A static site with no build step: open `index.html` through any web server.

| File | What it does |
| --- | --- |
| `app.js` | Lists, sorting, search and the course sheet |
| `semester.js` | The CGPA calculator |
| `glass.js` | WebGL background light and glass grade letters |
| `bar.js` | The liquid glass tab bar |
| `intro.js` | The opening animation |
| `data.json` | Courses, averages and cutoffs |
| `more.json` | Names and credits of courses without grades here |
| `sw.js` | Offline copy, and a check for a newer release on every open |

## Data

Elective lists come from the [DVM timetable](https://timetable.bits-dvm.org). Past cutoffs don't predict this semester's.
