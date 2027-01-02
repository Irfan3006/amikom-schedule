# amikom-schedule

A client-side web application that presents the class schedule for Universitas Amikom Yogyakarta, Semester Ganjil 2026/2027, in an interactive and searchable format.

The main application runs directly in the browser from `index.html` with no backend, no authentication, and no build step required. Static directory pages are also generated so search engines can index schedules by study program, lecturer, course, class, room, day, and cohort.

## Live Demo

https://amikom-schedule.vercel.app/

## Features

- Today tab that activates automatically on weekdays and highlights ongoing classes
- Real-time indicator with a "now" line, live badges, and a countdown for the next class
- Fast search with typo tolerance (fuzzy matching) across course names, lecturers, rooms, cohorts, and class codes
- Combined filters for day, session time, room, faculty, study program, cohort, class (including combined classes from the same program), and type (theory or practicum)
- Dynamic option counts for cohort and class filters based on other active filters
- Room view with a weekly matrix per room, occupancy percentage, sticky time column on mobile, and current session marker
- Day view grouped by session time, room, or study program
- Free room finder for a selected day and session
- Shareable URL that stores the current filter and tab state in the query string
- Export to CSV, print support, responsive mobile layout, and a dark mode toggle

## Static SEO Pages

The repository includes 894 crawlable URLs listed in `sitemap.xml`, generated from the schedule data inside `index.html`:

- `/prodi/`: 19 study program pages
- `/dosen/`: 278 individual lecturer pages
- `/matkul/`: 381 course pages
- `/kelas/`: 127 class pages (including combined classes per cohort and program)
- `/ruang/`: 71 room and laboratory matrix pages
- `/ruang-kosong/`: static availability overview across all 25 weekly sessions
- `/hari/`: 5 weekday pages (Monday to Friday)
- `/angkatan/`: 4 cohort pages (2023 to 2026)

Each page includes unique titles, meta descriptions, canonical URLs, Open Graph tags, JSON-LD structured data, breadcrumbs, and internal links back to the interactive app.

## Tech Stack

- HTML, CSS, and vanilla JavaScript
- Node.js (used only for the optional static SEO page generator, zero external dependencies)
- Vercel static hosting with `vercel.json` (`trailingSlash: true`)

## Getting Started

1. Clone the repository.
2. Open `index.html` in a browser (or serve the folder with any static HTTP server so root-relative directory links work properly).
3. If schedule data inside `index.html` is updated, regenerate all static pages, `sitemap.xml`, and `llms.txt` with:

```bash
node scripts/generate-seo-pages.js
```
