from jobfeed.feed import search


def test_search_filters_city_and_role_case_insensitively():
    jobs = [
        {
            "company": "Acme",
            "title": "Data Analyst",
            "city": "PUNE",
            "experience": "0-2 years",
            "posted_on": "2026-03-01",
        },
        {
            "company": "Beta",
            "title": "Data Engineer",
            "city": "Mumbai",
            "experience": "Fresher",
            "posted_on": "2026-03-02",
        },
    ]

    assert [job["company"] for job in search(jobs, city="pune", role_contains="ANALYST")] == ["Acme"]


def test_search_sorts_newest_first_and_can_include_non_freshers():
    jobs = [
        {
            "company": "Older",
            "title": "Analyst",
            "city": "Pune",
            "experience": "2 years",
            "posted_on": "2026-01-01",
        },
        {
            "company": "Newer",
            "title": "Analyst",
            "city": "Pune",
            "experience": "2 years",
            "posted_on": "2026-02-01",
        },
    ]

    assert search(jobs) == []
    assert [job["company"] for job in search(jobs, fresher_only=False)] == ["Newer", "Older"]
