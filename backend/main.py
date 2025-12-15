from fastapi import FastAPI, File, UploadFile, Form, HTTPException # type: ignore
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse # type: ignore
from fastapi.middleware.cors import CORSMiddleware # type: ignore
from fastapi.staticfiles import StaticFiles # type: ignore
from pydantic import BaseModel # type: ignore
from datetime import datetime
from typing import List
import io
import json
import traceback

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
async def detect_ppe(file: UploadFile = File(...)):
    if file.content_type.split("/")[0] != "image":
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload an image.")

    print("PPE Detection API called")
    print(f"Received file: {file.filename}, Content-Type: {file.content_type}")

    try:
        content = await file.read()
        image_bytes = io.BytesIO(content)
        detections, image_size = detector.detect_ppe(image_bytes)

        # Count all detection types using mapped labels
        helmet_count = sum(1 for det in detections if det['label'] == 'helmet')
        no_helmet_count = sum(1 for det in detections if det['label'] == 'no_helmet')
        person_count = sum(1 for det in detections if det['label'] == 'person')
        vest_count = sum(1 for det in detections if det['label'] == 'vest')
        no_vest_count = sum(1 for det in detections if det['label'] == 'no_vest')
        mask_count = sum(1 for det in detections if det['label'] == 'mask')
        no_mask_count = sum(1 for det in detections if det['label'] == 'no_mask')

        # Create analysis
        analysis = detector.create_analysis(detections)

        # Log detection details for debugging
        print(f"\n{'='*50}")
        print(f"Total detections: {len(detections)}")
        print(f"Helmets: {helmet_count}, No Helmets: {no_helmet_count}")
        print(f"Persons: {person_count}")
        print(f"Vests: {vest_count}, No Vests: {no_vest_count}")
        print(f"Masks: {mask_count}, No Masks: {no_mask_count}")
        print(f"{'='*50}\n")

        return {
            "Success": True,
            "detections": detections,
            "analysis": analysis,
            "counts": {
                "helmet": helmet_count,
                "no_helmet": no_helmet_count,
                "person": person_count,
                "vest": vest_count,
                "no_vest": no_vest_count,
                "mask": mask_count,
                "no_mask": no_mask_count,
                "total": len(detections)
            },
            "image_size": image_size,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        print(f"Detection error: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Detection failed: {str(e)}")


@app.post("/api/annotate")
async def annotate_image(
    file: UploadFile = File(...),
):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload an image.")
    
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

    try:
        print("\n📄 Generating PDF Report...")
        pdf_data = json.loads(data)
        image_bytes = await file.read()
        
        # Generate PDF
        pdf_buffer = generate_pdf_report(
            image_bytes=image_bytes,
            detections=pdf_data.get("detections", []),
            analysis=pdf_data.get("analysis", {}),
            location=pdf_data.get("location", "Not specified"),
            inspector=pdf_data.get("inspector", "Not specified")
        )

        print("✓ PDF generated successfully\n")
        
        return StreamingResponse(
            io.BytesIO(pdf_buffer),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=ppe-report-{datetime.now().strftime('%Y%m%d-%H%M%S')}.pdf"
            }
        )
    except Exception as e:
        print(f"Report generation error: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Report generation failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn # type: ignore
    uvicorn.run(app, host="0.0.0.0", port=8000)
