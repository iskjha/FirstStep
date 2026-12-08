# job-feed-starter (practice repo for a hiring task)

A small Python job feed. `jobfeed/feed.py` cleans `data/jobs.json` (325 fictional posts) into a fresher-only feed.
Run the API from the project directory with `python -m jobfeed.server`. It listens on
`http://127.0.0.1:8000`; query fresher jobs with `GET /jobs?city=Pune&q=analyst`.

The mobile-friendly frontend uses `index.html`, `assets/styles.css`, and `assets/app.js`.
From the project directory, run
`python run.py`, then open `http://127.0.0.1:8765`. Press Ctrl+C to stop the server. It loads `data/jobs.json` and provides
a debounced job-title search and a searchable multi-city filter. Selecting no cities shows no jobs;
"Select all" applies to every city, even when the city list is searched. Use the sort menu
to view newest or oldest jobs first. Results load in batches as you scroll; the full JSON
file is still loaded at startup. For a different port, use
`python -m http.server 8766 --bind 127.0.0.1` from the project directory.
The bundled listings are fictional; their placeholder links show a message instead of opening a job page.

Python must be installed and available on your PATH (or use its executable's full path).
No Node.js installation or extra packages are needed to run the frontend or API.
The frontend server is for local development only. The launcher serves files from the project directory.
The frontend reads the JSON directly; the separate Python API is optional for browsing the website.

Run the tests with `python -m pytest -q` (install `pytest` first if needed).

## Project layout

- `index.html`: page structure and accessible controls.
- `run.py`: localhost-only frontend server launcher on port 8765.
- `assets/styles.css`: layout, colors, animations, and responsive styles.
- `assets/app.js`: data preparation, filtering, rendering, and UI events.
- `data/jobs.json`: the sample dataset shared by the frontend and API.
- `jobfeed/feed.py`: Python data loading, city normalization, deduplication, and search.
- `jobfeed/server.py`: the optional JSON API.
- `tests/`: Python unit and HTTP integration tests.

## Data flow

The browser fetches the JSON once, normalizes city names, removes duplicate posts,
and keeps jobs accepting zero or one year of experience. The first duplicate wins,
even if a later copy has different experience requirements. Deduplication uses
company, title, and normalized city, not the application URL.

Searchable titles and both date orders are prepared once at load time. Changing
filters reuses these values instead of normalizing and sorting the feed again.
Job cards are appended in batches of 12, and date formatting uses a shared formatter.
Missing posting dates appear last in either frontend sort order.

The Python API performs its own equivalent cleaning and search. Keep both
implementations consistent when changing eligibility or normalization rules.
No frontend build step or external runtime dependencies are required.
