# Beti's Grades

Grade cutoffs and class averages for BITS Pilani courses, by branch.

Live site: https://shiven-gitt.github.io/betis-grades/

- Enter a BITS ID or pick branches to see core courses and electives
- Browse humanities electives, or any department
- Sort by code, easiest A or average grade
- Drag through the marks to see the grade each one would have earned
- CGPA, semester by semester: a BITS ID fills in the courses of every semester (kept on your device), with summer terms, repeated courses and NC
- Degree: humanities, discipline and open electives done and left, for single and dual degrees, plus a minor and the finance offshoot
- On this semester, and Fits my week: lists of what runs now, without whatever clashes with your classes and exams
- Marks you still need for each grade, from the marks you have and the marks left
- Use on another device: a code to scan, or a link, carries your details from phone to laptop and back
- Timetable: your week at a glance, with your own lecture, tutorial and lab sections, saved as a picture or a wallpaper
- Calendar: classes, exams, holidays and clashes this semester, with a file for your phone's calendar

A static site with no build step: open `index.html` through any web server.

| File | What it does |
| --- | --- |
| `app.js` | Lists, sorting, search and the course sheet |
| `plan.js` | Which courses belong to which semester, the SGPA and CGPA sums, and which requirement each elective meets |
| `semester.js` | The CGPA screen |
| `calendar.js` | The calendar screen |
| `week.js` | The timetable: the week, choosing sections, adding and dropping courses |
| `photo.js` | Draws the week as a picture, on the device, in WebGL and canvas |
| `degree.js` | The degree screen: electives, minor and finance offshoot |
| `pass.js` | Copies a student's details to another device. They travel inside the code or link itself, not through a server |
| `qr.js` | Draws and reads QR codes: [qr](https://github.com/paulmillr/qr) 0.7.2 by Paul Miller, MIT license |
| `glass.js` | WebGL background light and glass grade letters |
| `bar.js` | The liquid glass tab bar |
| `intro.js` | The opening animation |
| `data.json` | Courses, averages and cutoffs |
| `more.json` | Names and credits of courses without grades here |
| `plan.json` | Semester-wise courses of every degree and dual pair at Pilani, elective rules and minors |
| `table.json` | This semester's timetable, exam slots and dates |
| `sw.js` | Offline copy, and a check for a newer release on every open |

## Data

Elective lists, elective rules, minors and semester plans come from the BITS Bulletin 2025-26, with the [DVM timetable](https://timetable.bits-dvm.org) for newer electives and the registration packages for the first year. The calendar comes from the tentative timetable of 23 December 2026, and the summer courses from the summer timetable of 2026. The finance offshoot follows the Practice School Division's orientation slides: the grade points of six courses, out of 60. Past cutoffs don't predict this semester's.
