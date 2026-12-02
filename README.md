# hti-gpa-calc-react
React (Vite) frontend plus Node.js serverless API (`/api`) for the HTI GPA calculator. Separate copy of hti-gpa-calc-fixed.
Stage 1: React shell renders the page; the proven calculation engine (public/js) runs unchanged, so numbers match the fixed site. Stage 2: screens move to React state/components.
API: /api/health, /api/catalog, /api/rules (stateless, no database, no secrets).
