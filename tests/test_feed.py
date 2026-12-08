import json

import pytest

from jobfeed.feed import dedupe, fresher_feed, load, min_years, normalize_city


def test_city_aliases_ignore_case():
    assert normalize_city("bangalore") == "Bengaluru"
    assert normalize_city("Bangalore") == "Bengaluru"
    assert normalize_city("PUNE") == "Pune"


def test_min_years_takes_the_lowest_number():
    assert min_years("0-2 yrs") == 0
    assert min_years("1-3 years") == 1
    assert min_years("5+ years") == 5


def test_dedupe_ignores_case_and_tracking_params():
    a = {"company": "Acme Labs", "title": "Data Analyst", "city": "Pune", "url": "https://x/1"}
    b = {"company": "Acme Labs", "title": "DATA ANALYST", "city": "pune", "url": "https://x/1?utm_source=feed"}
    assert len(dedupe([a, b])) == 1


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
