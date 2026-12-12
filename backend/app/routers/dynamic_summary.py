"""
Dynamic Summary — works for ANY uploaded CSV
GET /api/dynamic-summary/{dataset_id}

Automatically detects column types and returns chart-ready data:
- Categorical columns → bar/pie chart data (value counts)
- Numeric columns     → histogram bins + stats
- Returns top-level stats for stat cards
"""
import pandas as pd
from fastapi import APIRouter
from app.routers.upload import get_dataframe

router = APIRouter()


def _value_counts(series: pd.Series, top_n: int = 10) -> list[dict]:
    vc = series.value_counts().head(top_n).reset_index()
    vc.columns = ["name", "count"]
    return vc.to_dict(orient="records")


def _histogram(series: pd.Series, bins: int = 6) -> list[dict]:
    try:
        cut, edges = pd.cut(series.dropna(), bins=bins, retbins=True)
        counts = cut.value_counts().sort_index()
        result = []
        for interval, count in counts.items():
            label = f"{interval.left:.1f}–{interval.right:.1f}"
            result.append({"range": label, "count": int(count)})
        return result
    except Exception:
        return []


def _safe_stat(val) -> str:
    try:
        if pd.isna(val):
            return "N/A"
        return str(val)
    except Exception:
        return "N/A"


@router.get("/dynamic-summary/{dataset_id}")
def get_dynamic_summary(dataset_id: str):
    df = get_dataframe(dataset_id)

    total_rows = len(df)
    charts = []
    stat_cards = [{"label": "Total Records", "value": str(total_rows)}]

    for col in df.columns:
        series = df[col].dropna()
        if len(series) == 0:
            continue

        nunique = series.nunique()
        dtype = str(series.dtype)

        # Numeric column
        if dtype in ("int64", "float64", "int32", "float32") or (
            dtype == "object" and pd.to_numeric(series, errors="coerce").notna().mean() > 0.8
        ):
            numeric_series = pd.to_numeric(series, errors="coerce").dropna()
            if len(numeric_series) == 0:
                continue

            mean_val = round(float(numeric_series.mean()), 2)
            min_val  = round(float(numeric_series.min()), 2)
            max_val  = round(float(numeric_series.max()), 2)

            # Add to stat cards (first 4 numeric cols only)
            if len([s for s in stat_cards if s.get("type") == "numeric"]) < 4:
                stat_cards.append({
                    "label": col,
                    "value": str(mean_val),
                    "sub": f"avg  •  min {min_val}  •  max {max_val}",
                    "type": "numeric",
                })

            hist = _histogram(numeric_series)
            if hist:
                charts.append({
                    "id": f"hist_{col}",
                    "title": col,
                    "type": "bar",
                    "data": hist,
                    "x_key": "range",
                    "y_key": "count",
                })

        # Categorical column (low cardinality)
        elif nunique <= 20:
            vc = _value_counts(series)
            if not vc:
                continue

            top_val = vc[0]["name"] if vc else "N/A"

            # Add top 3 categorical cols to stat cards
            if len([s for s in stat_cards if s.get("type") == "categorical"]) < 3:
                stat_cards.append({
                    "label": col,
                    "value": str(top_val),
                    "sub": f"{vc[0]['count']} records",
                    "type": "categorical",
                })

            # Pie for <= 6 unique values, bar otherwise
            chart_type = "pie" if nunique <= 6 else "bar"
            charts.append({
                "id": f"cat_{col}",
                "title": col,
                "type": chart_type,
                "data": vc,
                "x_key": "name",
                "y_key": "count",
            })

        # High cardinality text — skip
        else:
            continue

    return {
        "dataset_id": dataset_id,
        "total_rows": total_rows,
        "columns": list(df.columns),
        "stat_cards": stat_cards,
        "charts": charts,
    }
