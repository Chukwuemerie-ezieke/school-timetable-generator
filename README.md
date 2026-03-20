# School Timetable Generator

**The Incubators Secondary Academy Ufuma** — Interactive weekly timetable and activity planner.

## Features

### Setup & Configuration
- Add class arms (JSS1A, JSS1B, SS2A, etc.)
- Add subjects with automatic color-coding
- Add teachers with names and initials
- Assign teachers to specific subjects and classes
- Pre-configured period schedule: 8 periods/day with Assembly/Devotion, Short Break, and Lunch Break

### Auto-Assignment Engine
- One-click timetable generation for all classes
- Even distribution of subjects across the week (max 2 appearances per day)
- Teacher clash detection across all classes
- Clashes highlighted in red with suggested fixes

### Timetable Display
- Color-coded weekly grid per class arm
- Each cell shows subject name + teacher initials
- Drag-and-drop editing to swap periods
- Assembly and break periods clearly marked

### Master Timetable View
- All classes displayed side-by-side per day
- Cross-class teacher clash indicators

### Export
- Print / Save as PDF with school header and logo placeholder
- Export as CSV for admin records
- Export as Excel
- School branding: "First Term, 2025/2026 Academic Session"

## Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend:** Express.js, SQLite (Drizzle ORM)
- **Build:** Vite

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run production server
NODE_ENV=production node dist/index.cjs
```

The app runs on `http://localhost:5000`.

## School Branding

- Colors: Green (#1a7a3e) and White
- Label: "The Incubators Secondary Academy Ufuma"
- Term: "First Term, 2025/2026 Academic Session"
- Logo placeholder included in print exports

## License

MIT
