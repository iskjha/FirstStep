import json
from threading import Thread
from urllib.request import urlopen

from jobfeed.server import create_server


def test_jobs_endpoint_returns_filtered_json():
    jobs = [
        {
            "company": "Acme",
            "title": "Data Analyst",
            "city": "Pune",
            "experience": "Fresher",
            "posted_on": "2026-03-01",
        },
        {
            "company": "Beta",
            "title": "Data Engineer",
            "city": "Pune",
            "experience": "Fresher",
            "posted_on": "2026-03-02",
        },
    ]
    server = create_server(port=0, jobs=jobs)
    thread = Thread(target=server.serve_forever)
    thread.start()
    try:
        url = "http://127.0.0.1:{}/jobs?city=Pune&q=analyst".format(server.server_port)
        with urlopen(url) as response:
            assert response.headers["Content-Type"].startswith("application/json")
            results = json.load(response)
        assert [job["company"] for job in results] == ["Acme"]

        with urlopen("http://127.0.0.1:{}/".format(server.server_port)) as response:
            assert response.geturl().endswith("/jobs")
            assert len(json.load(response)) == 2
    finally:
        server.shutdown()
        thread.join()
        server.server_close()
