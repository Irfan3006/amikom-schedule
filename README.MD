# amikom-schedule

A client-side web application that presents the class schedule for Universitas Amikom Yogyakarta, Semester Ganjil 2026/2027, in an interactive and searchable format.

The application runs entirely in the browser from a single HTML file. No backend, no authentication, and no build step are required.

## Live Demo

https://amikom-schedule.vercel.app/

## Features

- Today tab that activates automatically on weekdays and highlights ongoing classes
- Real-time indicator with a "now" line, live badges, and a countdown for the next class
- Fast search with typo tolerance (fuzzy matching) across course names, lecturers, rooms, and class codes
- Combined filters for day, session time, room, faculty, study program, cohort, class, and type (theory or practicum)
- Room view with a weekly matrix per room, occupancy percentage, and current session marker
- Day view grouped by session time, room, or study program
- Free room finder for a selected day and session
- Shareable URL that stores the current filter and tab state in the query string
- Export to CSV, print support, and a dark mode toggle

## Tech Stack

- HTML, CSS, and vanilla JavaScript
- Single self-contained file
- No external dependencies

## Getting Started

Clone the repository and open the main file in a browser.
