"""Load, normalize, deduplicate, and search fresher-friendly job listings."""

import json
import re
from typing import Optional


CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai",
}


def load(path="data/jobs.json"):
    """Read job records from a UTF-8 JSON file."""
    with open(path, encoding="utf-8") as source:
        return json.load(source)


def normalize_city(city: str) -> str:
    """Resolve city aliases and normalize capitalization."""
    city = city.strip()
    return CITY_ALIASES.get(city.casefold(), city.title())


def min_years(experience: str) -> Optional[int]:
    """Read the lower bound of a range; fresher and internship posts accept 0."""
    experience = experience.lower()
    if "fresher" in experience or "intern" in experience:
        return 0

    match = re.search(r"\d+", experience)
    return int(match.group()) if match else None


def is_fresher(job) -> bool:
    """A post is for freshers if it accepts 0 or 1 years."""
    years = min_years(job["experience"])
    return years is not None and years <= 1


def dedupe(jobs):
    """Keep the first post for each case-insensitive company, title, and city."""
    seen = set()
    unique_jobs = []
    for job in jobs:
        key = (
            job["company"].strip().casefold(),
            job["title"].strip().casefold(),
            normalize_city(job["city"]).casefold(),
        )
        if key not in seen:
            seen.add(key)
            unique_jobs.append(job)
    return unique_jobs


def fresher_feed(jobs):
    """Return unique fresher-friendly posts without modifying the input."""
    return [
        dict(job, city=normalize_city(job["city"]))
        for job in dedupe(jobs)
        if is_fresher(job)
    ]


def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Filter jobs and return the newest matches first."""
    if fresher_only:
        results = fresher_feed(jobs)
    else:
        results = [
            dict(job, city=normalize_city(job["city"]))
            for job in dedupe(jobs)
        ]

    if city:
        normalized_city = normalize_city(city).casefold()
        results = [
            job for job in results
            if job["city"].casefold() == normalized_city
        ]
    if role_contains:
        query = role_contains.casefold()
        results = [job for job in results if query in job["title"].casefold()]

    return sorted(results, key=lambda job: job.get("posted_on") or "", reverse=True)
