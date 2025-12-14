from fastapi import FastAPI, File, UploadFile, Form, HTTPException # type: ignore
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse # type: ignore
from fastapi.middleware.cors import CORSMiddleware # type: ignore
from fastapi.staticfiles import StaticFiles # type: ignore
from pydantic import BaseModel # type: ignore
import io
import json
from datetime import datetime
from typing import List

from app.models import PPE_Detector
from app.utils import generate_pdf_report
from app.config import settings

app = FastAPI(title="PPE Detection API", description="Helmet Detection API using YOLov8", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

#initialize detector
detector = PPE_Detector(model_path=settings.MODEL_PATH, conf_thresh=settings.CONF_THRESHOLD)

@app.get("/")
async def root():
    return {"message": "PPE Detection API", "status": "running"}

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.post("/api/detect")
async def detect_ppe(
    file: UploadFile = File(...)
):
    if file.content_type.split("/")[0] != "image":
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload an image.")

    if file.spool_max_size > settings.MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds the maximum limit.")

    try:
        content = await file.read()
        image_bytes = io.BytesIO(content)
        detections, image_size = detector.detect_ppe(image_bytes)

        helmet_count = sum(1 for det in detections if det['label'] == 'helmet')
        no_helmet_count = sum(1 for det in detections if det['label'] == 'no_helmet')

        # create analysis summary
        analysis = detector.create_analysis(detections)

        return {
            "Success": True,
            "detections": detections,
            "analysis": analysis,
            "counts": {
                "helmet": helmet_count,
                "no_helmet": no_helmet_count,
                "total": len(detections)
            },
            "image_size": image_size,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Detection failed: {str(e)}")

@app.post("/api/annotate")
async def annotate_image(
    file: UploadFile = File(...),
):
    if file.content_type.split("/")[0] != "image":
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload an image.")

    if file.spool_max_size > settings.MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds the maximum limit.")

    try:
        content = await file.read()
        image_bytes = io.BytesIO(content)
        annotated_image = detector.annotate_image(image_bytes)

        img_byte_arr = io.BytesIO()
        annotated_image.save(img_byte_arr, format='JPEG')
        img_byte_arr.seek(0)
        return StreamingResponse(img_byte_arr, media_type="image/jpeg", headers={"Content-Disposition": "inline; filename=annotated.jpg"})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Annotation failed: {str(e)}")
    
@app.post("/api/report")
async def generate_report(
    file: UploadFile = File(...),
    data: str = Form(...)
):
    if file.content_type.split("/")[0] != "image":
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload an image.")

    if file.spool_max_size > settings.MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds the maximum limit.")

    try:
        pdf_data = json.loads(data)
        image_bytes = await file.read()
        pdf_buffer = generate_pdf_report(image_bytes=image_bytes, detections=pdf_data.get("detections", []), analysis=pdf_data.get("analysis", {}), location=pdf_data.get("location", "Not specified"), inspector=pdf_data.get("inspector", "Not specified"))

        return StreamingResponse(io.BytesIO(pdf_buffer), media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=ppe-report-{datetime.now().strftime('%Y%m%d-%H%M%S')}.pdf"})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Report generation failed: {str(e)}")
    

if __name__ == "__main__":
    import uvicorn # type: ignore
    uvicorn.run(app, host="0.0.0.0", port=8000)