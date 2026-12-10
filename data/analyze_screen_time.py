"""
Analyzes screen_time_data.csv
Actual columns: user_id, date, total_screen_time_hours, productive_time_hours,
                social_media_hours, entertainment_hours, communication_hours,
                attention_span_minutes, focus_sessions, breaks_taken,
                sleep_hours, productivity_score, mood, primary_device
"""

import csv
import json
import statistics
from collections import defaultdict

CSV_PATH = (
    r"c:\Users\Lenovo\OneDrive\Desktop\ai story telling"
    r"\Ai-powered-Data-Storytelling-\data\screen_time_data.csv"
)

# ── load ──────────────────────────────────────────────────────────────────────

with open(CSV_PATH, encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

total_rows = len(rows)

# ── helper: bucket total_screen_time_hours into ranges ───────────────────────

def screen_time_bucket(hours_str):
    h = float(hours_str)
    if h < 2:
        return "Less than 2"
    elif h < 4:
        return "2–4"
    elif h < 6:
        return "4–6"
    elif h < 8:
        return "6–8"
    elif h <= 10:
        return "8–10"
    else:
        return "More than 10"

# ── helper: bucket attention_span_minutes ─────────────────────────────────────

def attention_bucket(mins_str):
    m = float(mins_str)
    if m < 10:
        return "Less than 10 min"
    elif m < 30:
        return "10–30 min"
    elif m < 60:
        return "30–60 min"
    else:
        return "More than 60 min"

# ── helper: productivity label from score ─────────────────────────────────────

def productivity_label(score_str):
    s = float(score_str)
    if s < 40:
        return "Unproductive (<40)"
    elif s < 60:
        return "Low (40–59)"
    elif s < 80:
        return "Moderate (60–79)"
    else:
        return "High (80–100)"

# ── annotate each row ─────────────────────────────────────────────────────────

for r in rows:
    r["_screen_time_range"] = screen_time_bucket(r["total_screen_time_hours"])
    r["_attention_bucket"]  = attention_bucket(r["attention_span_minutes"])
    r["_productivity_label"]= productivity_label(r["productivity_score"])

# ── value_counts helper ───────────────────────────────────────────────────────

def value_counts(field):
    counts = defaultdict(int)
    for r in rows:
        counts[r[field]] += 1
    return dict(sorted(counts.items(), key=lambda x: -x[1]))

# ── numeric summary helper ────────────────────────────────────────────────────

def num_summary(field):
    vals = [float(r[field]) for r in rows]
    return {
        "min":    round(min(vals), 2),
        "max":    round(max(vals), 2),
        "mean":   round(statistics.mean(vals), 2),
        "median": round(statistics.median(vals), 2),
        "stdev":  round(statistics.stdev(vals), 2),
    }

# ── cross count helper ────────────────────────────────────────────────────────

def cross_count(field1, field2):
    result = defaultdict(lambda: defaultdict(int))
    for r in rows:
        result[r[field1]][r[field2]] += 1
    return {k: dict(sorted(v.items(), key=lambda x: -x[1]))
            for k, v in sorted(result.items())}

# ── build output ──────────────────────────────────────────────────────────────

output = {
    "dataset_info": {
        "total_rows":    total_rows,
        "unique_users":  len(set(r["user_id"] for r in rows)),
        "date_range": {
            "start": min(r["date"] for r in rows),
            "end":   max(r["date"] for r in rows),
        },
        "columns": list(rows[0].keys())[:14],  # original columns only
    },

    "value_counts": {
        "mood":              value_counts("mood"),
        "primary_device":    value_counts("primary_device"),
        "screen_time_range": value_counts("_screen_time_range"),
        "attention_bucket":  value_counts("_attention_bucket"),
        "productivity_label":value_counts("_productivity_label"),
    },

    "numeric_summaries": {
        "total_screen_time_hours":  num_summary("total_screen_time_hours"),
        "productive_time_hours":    num_summary("productive_time_hours"),
        "social_media_hours":       num_summary("social_media_hours"),
        "entertainment_hours":      num_summary("entertainment_hours"),
        "communication_hours":      num_summary("communication_hours"),
        "attention_span_minutes":   num_summary("attention_span_minutes"),
        "focus_sessions":           num_summary("focus_sessions"),
        "breaks_taken":             num_summary("breaks_taken"),
        "sleep_hours":              num_summary("sleep_hours"),
        "productivity_score":       num_summary("productivity_score"),
    },

    "cross_counts": {
        "productivity_label_by_screen_time_range": cross_count(
            "_screen_time_range", "_productivity_label"
        ),
        "attention_bucket_by_device": cross_count(
            "primary_device", "_attention_bucket"
        ),
        "mood_by_screen_time_range": cross_count(
            "_screen_time_range", "mood"
        ),
        "productivity_label_by_mood": cross_count(
            "mood", "_productivity_label"
        ),
    },
}

print(json.dumps(output, indent=2, ensure_ascii=False))
