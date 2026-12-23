# Beti's Grades

Grade cutoffs and class averages for BITS Pilani courses, by branch.

Live site: https://shiven-gitt.github.io/betis-grades/

- Enter a BITS ID or pick branches to see core courses and electives
- Browse humanities electives, or any department
- Sort by code, easiest A or average grade
- Drag through the marks to see the grade each one would have earned

A static site with no build step: open `index.html` through any web server.

| File | What it does |
| --- | --- |
| `app.js` | Lists, sorting, search and the course sheet |
| `glass.js` | WebGL background light and glass grade letters |
| `intro.js` | The opening animation |
| `data.json` | Courses, averages and cutoffs |
| `sw.js` | Offline copy; its version changes with every release |

## Data

Grade data was compiled by Pratyush Goenka for [curve.pilani](https://curve.pilani.online). Elective lists come from the [DVM timetable](https://timetable.bits-dvm.org). Both are used with permission. Past cutoffs don't predict this semester's.
