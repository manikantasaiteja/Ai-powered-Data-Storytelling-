"""
Step 1 – CSV Ingestion & Storage
POST /api/upload
- Parses the uploaded CSV (supports both numeric and survey/instruction formats)
- Stores rows in-memory (keyed by dataset_id)
- Optionally persists to Supabase
"""
import io
import uuid
import pandas as pd
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.database import save_dataset_rows

router = APIRouter()

# In-memory store: dataset_id → DataFrame
_store: dict[str, pd.DataFrame] = {}


@router.post("/upload", summary="Step 1: Upload & store CSV dataset")
async def upload_csv(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are accepted.")

    content = await file.read()
    try:
        # Try UTF-8, fall back to latin-1 for special characters
        try:
            df = pd.read_csv(io.BytesIO(content), encoding="utf-8-sig")
        except UnicodeDecodeError:
            df = pd.read_csv(io.BytesIO(content), encoding="latin-1")
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Could not parse CSV: {e}")

    if df.empty:
        raise HTTPException(status_code=422, detail="CSV file is empty.")

    dataset_id = str(uuid.uuid4())
    _store[dataset_id] = df

    # Step 8 – persist to Supabase asynchronously (silent on failure)
    save_dataset_rows(dataset_id, df.fillna("").head(500).to_dict(orient="records"))

    return {
        "dataset_id": dataset_id,
        "message": f"Uploaded '{file.filename}' — {len(df)} rows, {len(df.columns)} columns.",
        "columns": list(df.columns),
        "rows": len(df),
    }


def get_dataframe(dataset_id: str) -> pd.DataFrame:
    """Retrieve stored DataFrame. Raises 404 if not found."""
    df = _store.get(dataset_id)
    if df is None:
        raise HTTPException(status_code=404, detail="Dataset not found. Please upload again.")
    return df
