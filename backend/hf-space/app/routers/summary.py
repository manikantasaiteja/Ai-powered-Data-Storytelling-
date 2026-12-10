"""
Step 2 – Data Analysis Agent (REST layer)
GET /api/summary/{dataset_id}
Handles both dataset formats:
  A) Numeric  (user_id, screen_time_hours, productivity_score, mood …)
  B) Survey   (Age Group, Gender, Device, App Category, Screen Time Period …)
  C) LLM fine-tune (instruction / response columns)
"""
import pandas as pd
from fastapi import APIRouter
from app.routers.upload import get_dataframe

router = APIRouter()

# ── column name normalisation maps ──────────────────────────────────────────
SURVEY_COL_MAP = {
    "Age Group":           "age_group",
    "Gender":              "gender",
    "Education Level":     "education",
    "Occupation":          "occupation",
    "Average Screen Time": "screen_time",
    "Device":              "device",
    "Screen Activity":     "activity",
    "App Category":        "app_category",
    "Screen Time Period":  "period",
}

SCREEN_LABEL_MAP = {
    "Less than 2":  "Less than 2h",
    "2–4":          "2–4h",
    "4–6":          "4–6h",
    "6–8":          "6–8h",
    "8–10":         "8–10h",
    "10-Aug":       "8–10h",   # encoding artefact
    "More than 10": "More than 10h",
}
SCREEN_ORDER = ["Less than 2h","2–4h","4–6h","6–8h","8–10h","More than 10h"]


def _counts(series: pd.Series) -> list[dict]:
    vc = series.value_counts().reset_index()
    vc.columns = ["name", "count"]
    return vc.to_dict(orient="records")


def _shorten_app(name: str) -> str:
    if "Social Media" in name:  return "Social Media"
    if "Streaming"    in name:  return "Streaming"
    if "Productivity" in name:  return "Productivity"
    if "Messaging"    in name:  return "Messaging"
    if "Gaming"       in name:  return "Gaming"
    return name


def _shorten_activity(name: str) -> str:
    if "Academic" in name or "Work" in name: return "Academic/Work"
    if "Entertainment" in name:              return "Entertainment"
    return name


@router.get("/summary/{dataset_id}", summary="Step 2: Compute dataset summary & statistics")
def get_summary(dataset_id: str):
    df = get_dataframe(dataset_id)
    cols = set(df.columns)

    # ── Detect format ────────────────────────────────────────────────────────
    is_numeric = "total_screen_time_hours" in cols
    is_survey  = "Average Screen Time" in cols or "age_group" in cols
    is_llm     = "instruction" in cols and "response" in cols

    if is_llm:
        return _summarise_llm(df)
    elif is_numeric:
        return _summarise_numeric(df)
    else:
        return _summarise_survey(df)


# ── FORMAT A: numeric ─────────────────────────────────────────────────────────

def _summarise_numeric(df: pd.DataFrame) -> dict:
    total = len(df)
    act_cols = [c for c in df.columns if c.endswith("_hours")
                and c not in ("total_screen_time_hours",)]

    def safe_mean(col): return round(float(df[col].mean()), 2) if col in df.columns else 0
    def top(col): return str(df[col].value_counts().idxmax()) if col in df.columns else "N/A"

    scatter = []
    if {"total_screen_time_hours", "productivity_score"}.issubset(df.columns):
        for _, r in df.dropna(subset=["total_screen_time_hours","productivity_score"]).iterrows():
            scatter.append({
                "screen_time":  round(float(r["total_screen_time_hours"]), 1),
                "productivity": round(float(r["productivity_score"]), 1),
                "mood":         str(r.get("mood", "neutral")),
                "user":         str(r.get("user_id", "")),
            })

    bins   = [0,20,30,45,60,90,200]
    labels = ["<20m","20-30m","30-45m","45-60m","60-90m","90m+"]
    attn_dist = []
    if "attention_span_minutes" in df.columns:
        cut = pd.cut(df["attention_span_minutes"].dropna(), bins=bins, labels=labels)
        attn_dist = [{"range": l, "count": int((cut==l).sum())} for l in labels]

    daily = []
    if "date" in df.columns:
        g = df.groupby("date").agg(
            screen_time=("total_screen_time_hours","mean"),
            productive_time=("productive_time_hours","mean"),
        ).round(2).reset_index()
        daily = g.to_dict(orient="records")

    # Build survey-compatible fields from numeric
    screen_dist = [{"range": "N/A (numeric)", "count": total, "pct": 100.0}]
    activity_dist = []
    for col in act_cols:
        activity_dist.append({"name": col.replace("_hours","").replace("_"," ").title(),
                               "count": int(df[col].notna().sum())})

    return {
        "total_rows":          total,
        "format":              "numeric",
        # Numeric-specific
        "avg_screen_time":     safe_mean("total_screen_time_hours"),
        "avg_productive_time": safe_mean("productive_time_hours"),
        "avg_attention_span":  safe_mean("attention_span_minutes"),
        "avg_productivity_score": safe_mean("productivity_score"),
        "avg_sleep_hours":     safe_mean("sleep_hours"),
        "top_mood":            top("mood"),
        "scatter_data":        scatter,
        "attention_distribution": attn_dist,
        "daily_trend":         daily,
        "activity_breakdown":  {c: round(float(df[c].mean()),2) for c in act_cols},
        "productivity_by_mood": (
            df.groupby("mood")["productivity_score"].mean().round(1).to_dict()
            if "mood" in df.columns and "productivity_score" in df.columns else {}
        ),
        # Survey-compatible stubs
        "screen_time_distribution": screen_dist,
        "age_group_dist":    [],
        "gender_dist":       [],
        "device_dist":       _counts(df["primary_device"]) if "primary_device" in df.columns else [],
        "app_category_dist": [],
        "activity_dist":     activity_dist,
        "period_dist":       [],
        "occupation_dist":   [],
        "education_dist":    [],
        "top_age_group":     "N/A",
        "top_device":        top("primary_device"),
        "top_app_category":  "N/A",
        "top_period":        "N/A",
        "pct_high_usage":    round(float((df.get("total_screen_time_hours",pd.Series())>8).mean()*100),1) if "total_screen_time_hours" in df.columns else 0,
        "pct_entertainment": 0,
        "screen_time_by_age": [],
        "screen_time_by_occupation": [],
    }


# ── FORMAT B: survey ──────────────────────────────────────────────────────────

def _summarise_survey(df: pd.DataFrame) -> dict:
    rename = {k:v for k,v in SURVEY_COL_MAP.items() if k in df.columns}
    df = df.rename(columns=rename)
    total = len(df)

    # Screen time dist
    screen_dist: list[dict] = []
    pct_high = 0.0
    if "screen_time" in df.columns:
        df["_st_label"] = df["screen_time"].map(SCREEN_LABEL_MAP).fillna(df["screen_time"])
        merged: dict[str, dict] = {}
        for lbl, cnt in df["_st_label"].value_counts().items():
            l = str(lbl)
            if l in merged:
                merged[l]["count"] += int(cnt)
            else:
                merged[l] = {"range": l, "count": int(cnt), "pct": 0.0}
        for v in merged.values():
            v["pct"] = round(v["count"]/total*100, 1)
        screen_dist = sorted(merged.values(), key=lambda x: SCREEN_ORDER.index(x["range"]) if x["range"] in SCREEN_ORDER else 99)
        high = sum(d["count"] for d in screen_dist if d["range"] in ("8–10h","More than 10h"))
        pct_high = round(high/total*100, 1)

    # App category (shortened)
    app_dist: list[dict] = []
    if "app_category" in df.columns:
        df["_app"] = df["app_category"].apply(_shorten_app)
        app_dist = _counts(df["_app"])

    # Activity
    act_dist: list[dict] = []
    pct_ent = 0.0
    if "activity" in df.columns:
        df["_act"] = df["activity"].apply(_shorten_activity)
        act_dist = _counts(df["_act"])
        pct_ent = round(df["_act"].value_counts(normalize=True).get("Entertainment",0)*100, 1)

    def top(col): return str(df[col].value_counts().idxmax()) if col in df.columns else "N/A"

    return {
        "total_rows":  total,
        "format":      "survey",
        "screen_time_distribution": screen_dist,
        "age_group_dist":    _counts(df["age_group"])    if "age_group"    in df.columns else [],
        "gender_dist":       _counts(df["gender"])       if "gender"       in df.columns else [],
        "device_dist":       _counts(df["device"])       if "device"       in df.columns else [],
        "app_category_dist": app_dist,
        "activity_dist":     act_dist,
        "period_dist":       _counts(df["period"])       if "period"       in df.columns else [],
        "occupation_dist":   _counts(df["occupation"])   if "occupation"   in df.columns else [],
        "education_dist":    _counts(df["education"])    if "education"    in df.columns else [],
        "top_age_group":     top("age_group"),
        "top_device":        top("device"),
        "top_app_category":  top("_app") if "_app" in df.columns else "N/A",
        "top_period":        top("period"),
        "pct_high_usage":    pct_high,
        "pct_entertainment": pct_ent,
        "screen_time_by_age":        [],
        "screen_time_by_occupation": [],
        # Numeric stubs
        "avg_screen_time": 0, "avg_productive_time": 0, "avg_attention_span": 0,
        "avg_productivity_score": 0, "avg_sleep_hours": 0, "top_mood": "N/A",
        "scatter_data": [], "attention_distribution": [], "daily_trend": [],
        "activity_breakdown": {}, "productivity_by_mood": {},
    }


# ── FORMAT C: LLM instruction/response ───────────────────────────────────────

def _summarise_llm(df: pd.DataFrame) -> dict:
    """Parse productivity / attention / work strategy fields from response column."""
    import re

    def extract(text: str, field: str) -> str:
        m = re.search(rf"{field}:\s*(.+?)\.", str(text))
        return m.group(1).strip() if m else ""

    records = []
    for _, row in df.iterrows():
        inst = str(row.get("instruction",""))
        resp = str(row.get("response",""))
        # Extract from instruction
        age_m   = re.search(r"A (.+?) (Student|Professional) with", inst)
        dev_m   = re.search(r"uses (Smartphone|Laptop/PC|Tablet|Television)", inst)
        st_m    = re.search(r"with (.+?) of daily screen", inst)
        act_m   = re.search(r"for (Entertainment.*?|Academic/Work-related)\.", inst)
        records.append({
            "age":        age_m.group(1).strip() if age_m else "",
            "occupation": age_m.group(2).strip() if age_m else "",
            "screen_time":dev_m and st_m and st_m.group(1).strip() or "",
            "device":     dev_m.group(1) if dev_m else "",
            "activity":   "Entertainment" if act_m and "Entertainment" in act_m.group(1) else "Academic/Work",
            "productivity": extract(resp, "Productivity level"),
            "attention":    extract(resp, "Attention span"),
            "work_strategy":extract(resp, "Work strategy"),
            "apps_usage":   extract(resp, "Productivity apps usage"),
        })

    rdf = pd.DataFrame(records)
    total = len(rdf)

    def rc(col):
        if col not in rdf.columns: return []
        return _counts(rdf[col].replace("",pd.NA).dropna())

    # Shorten productivity labels
    def shorten_prod(v: str) -> str:
        if "Extremely" in v: return "Extremely Productive"
        if "Moderately" in v: return "Moderately Productive"
        if "Unproductive" in v: return "Unproductive"
        return v

    if "productivity" in rdf.columns:
        rdf["_prod"] = rdf["productivity"].apply(shorten_prod)

    return {
        "total_rows": total,
        "format": "llm_instruction",
        "screen_time_distribution": rc("screen_time"),
        "age_group_dist":    rc("age"),
        "gender_dist":       [],
        "device_dist":       rc("device"),
        "app_category_dist": [],
        "activity_dist":     rc("activity"),
        "period_dist":       [],
        "occupation_dist":   rc("occupation"),
        "education_dist":    [],
        "top_age_group":     rdf["age"].value_counts().idxmax() if "age" in rdf.columns and not rdf["age"].empty else "N/A",
        "top_device":        rdf["device"].value_counts().idxmax() if "device" in rdf.columns and not rdf["device"].empty else "N/A",
        "top_app_category":  "N/A",
        "top_period":        "N/A",
        "pct_high_usage":    round(rdf["screen_time"].isin(["More than 10","10-Aug","8-10"]).mean()*100,1) if "screen_time" in rdf.columns else 0,
        "pct_entertainment": round((rdf["activity"]=="Entertainment").mean()*100,1) if "activity" in rdf.columns else 0,
        "productivity_dist": _counts(rdf["_prod"]) if "_prod" in rdf.columns else [],
        "attention_dist":    rc("attention"),
        "work_strategy_dist":rc("work_strategy"),
        "apps_usage_dist":   rc("apps_usage"),
        # stubs
        "screen_time_by_age":[], "screen_time_by_occupation":[],
        "avg_screen_time":0,"avg_productive_time":0,"avg_attention_span":0,
        "avg_productivity_score":0,"avg_sleep_hours":0,"top_mood":"N/A",
        "scatter_data":[],"attention_distribution":[],"daily_trend":[],
        "activity_breakdown":{},"productivity_by_mood":{},
    }
