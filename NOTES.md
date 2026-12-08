- Broke (issue 1): `min_years` read the wrong number from ranges ("0-2 yrs" -> 2, "1-3 years" -> 3),
  so freshers were dropped; city aliases and dedupe were case-sensitive ("Bangalore"/"PUNE" missed).
- Fixed: `min_years` takes the lowest number; `normalize_city` and `dedupe` use casefolded keys;
  all tests in `tests/` pass unchanged.
- Backend (issue 2): added `search(jobs, city=None, role_contains=None, fresher_only=True)` to
  `jobfeed/feed.py`; exposed as `GET /jobs?city=Pune&q=analyst` (stdlib `http.server`, no framework),
  returning JSON sorted newest first. Run: `python -m jobfeed.server`.
- Frontend (issue 3): `index.html` plus separate CSS/JS assets (serve with `python run.py`), debounced title search,
  searchable multi-city filter, newest/oldest sort, infinite scroll. Deployment link pending.
- Cleanup: cached title/date processing and shared date formatter; clearer Python names, UTF-8 loading; removed Node.js server.
