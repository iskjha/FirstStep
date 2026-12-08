- Broke (issue 1): `min_years` read the wrong number from ranges ("0-2 yrs" -> 2, "1-3 years" -> 3),
  so freshers were dropped; city aliases and dedupe were case-sensitive ("Bangalore"/"PUNE" missed).
- Fixed: `min_years` reads the first number; `normalize_city` and `dedupe` use casefolded keys.
  The original tests pass; additional tests cover experience, duplicates, and UTF-8 data.
- Backend (issue 2): added `search(jobs, city=None, role_contains=None, fresher_only=True)` to
  `jobfeed/feed.py`; exposed as `GET /jobs?city=Pune&q=analyst` (stdlib `http.server`, no framework),
  returning JSON sorted newest first. Run: `python -m jobfeed.server`.
- Frontend (issue 3): `index.html` plus separate CSS/JS assets (serve with `python run.py`), debounced title search,
  searchable multi-city filter, newest/oldest sort, infinite scroll. Live: https://firststep-y7uq.onrender.com
- Cleanup: cached title/date processing and shared date formatter; clearer Python names, UTF-8 loading; removed Node.js server.
