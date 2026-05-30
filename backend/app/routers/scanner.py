from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.scanner_engine import scanner_engine, ScanRequest

router = APIRouter(prefix="/api/scanner", tags=["Scanner"])


@router.get("/presets")
def get_presets():
    return scanner_engine.get_presets()


@router.post("/run")
def run_scan(body: ScanRequest, db: Session = Depends(get_db)):
    results = scanner_engine.run_scan(body.conditions, db)
    return {"count": len(results), "results": results}


@router.get("/result/{preset_id}")
def run_preset(preset_id: str, db: Session = Depends(get_db)):
    results = scanner_engine.run_preset(preset_id, db)
    if results is None:
        raise HTTPException(status_code=404, detail=f"Preset '{preset_id}' not found")
    return {"count": len(results), "preset_id": preset_id, "results": results}
