import json

import pytest

from jobfeed.feed import fresher_feed, load, min_years


@pytest.mark.parametrize(
    ("experience", "expected"),
    [
        ("Freshers welcome", 0),
        ("INTERNSHIP", 0),
        ("0 to 1 year", 0),
        ("Experience not listed", None),
    ],
)
def test_min_years_handles_text_and_unknown_experience(experience, expected):
    assert min_years(experience) == expected


def test_fresher_feed_keeps_first_duplicate_without_mutating_input():
    original = {
        "company": " Acme ",
        "title": "Analyst",
        "city": " Bangalore ",
        "experience": "Fresher",
    }
    duplicate = dict(original, company="acme", city="Bengaluru", title="ANALYST")
    experienced = dict(original, title="Engineer", experience="5+ years")
    junior_duplicate = dict(experienced, experience="Fresher")

    assert fresher_feed([original, duplicate, experienced, junior_duplicate]) == [
        dict(original, city="Bengaluru")
    ]
    assert original["city"] == " Bangalore "


def test_load_reads_utf8_job_data(tmp_path):
    jobs = [{"company": "Caf\u00e9", "city": "Pune"}]
    source = tmp_path / "jobs.json"
    source.write_text(json.dumps(jobs, ensure_ascii=False), encoding="utf-8")

    assert load(source) == jobs
