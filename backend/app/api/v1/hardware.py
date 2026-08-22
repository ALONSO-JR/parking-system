from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
import base64

from app.api.deps import get_current_active_user, require_role, get_hardware_manager
from app.hardware.manager import HardwareManager
from app.models import User, UserRole


router = APIRouter(prefix="/hardware", tags=["hardware"])


class BarrierControl(BaseModel):
    barrier: str
    action: str
    duration: Optional[float] = None


class RFIDSimulate(BaseModel):
    reader: str
    tag_id: str


@router.get("/status")
async def get_hardware_status(
    hardware: HardwareManager = Depends(get_hardware_manager),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    return hardware.get_status()


@router.post("/barrier")
async def control_barrier(
    control: BarrierControl,
    hardware: HardwareManager = Depends(get_hardware_manager),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    if control.action == "pulse":
        duration = control.duration or 0.5
        success = await hardware.barriers.pulse(control.barrier, duration)
    elif control.action == "open":
        success = await hardware.barriers.barriers[control.barrier].open()
    elif control.action == "close":
        success = await hardware.barriers.barriers[control.barrier].close()
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    if not success:
        raise HTTPException(status_code=500, detail="Barrier operation failed")
    
    return {"success": True, "barrier": control.barrier, "action": control.action}


@router.post("/rfid/simulate")
async def simulate_rfid(
    data: RFIDSimulate,
    hardware: HardwareManager = Depends(get_hardware_manager),
    current_user: User = Depends(require_role(UserRole.ADMIN))
):
    reader = hardware.rfid.readers.get(data.reader)
    if not reader:
        raise HTTPException(status_code=404, detail="RFID reader not found")
    
    if hasattr(reader, 'simulate_tag'):
        await reader.simulate_tag(data.tag_id)
        return {"success": True, "tag_id": data.tag_id}
    
    raise HTTPException(status_code=400, detail="Simulation not supported on real hardware")


@router.post("/printer/test")
async def test_printer(
    hardware: HardwareManager = Depends(get_hardware_manager),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    await hardware.printers.test_all()
    return {"success": True}


@router.post("/anpr/recognize")
async def recognize_plate(
    file: UploadFile = File(...),
    hardware: HardwareManager = Depends(get_hardware_manager),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    image_bytes = await file.read()
    results = await hardware.recognize_plate(image_bytes)
    
    return {
        "results": [
            {"plate": r.plate, "confidence": r.confidence, "region": r.region}
            for r in results
        ]
    }


@router.post("/anpr/recognize-base64")
async def recognize_plate_base64(
    image_base64: str = Form(...),
    hardware: HardwareManager = Depends(get_hardware_manager),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    image_bytes = base64.b64decode(image_base64)
    results = await hardware.recognize_plate(image_bytes)
    
    return {
        "results": [
            {"plate": r.plate, "confidence": r.confidence, "region": r.region}
            for r in results
        ]
    }