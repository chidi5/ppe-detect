# Demo Summary: PPE Vision Detector

## Application Overview

**Problem:**
Difficulty in manual checks when theres high staff count

**Solution:**
So, my app simply takes an image of your team or site members and with the help of an AI model, the image is
analyzed and the AI is able to detect whether member/persons are wearing the necessary PPE/Safety kits needed and a report
is generated.

---

## Features Demonstrated

### Core Features
- Image upload from UI
- PPE detection via `/detect` api
- Annotated image preview with bounding boxes
- Summary of helmet/no-helmet detections
- PDF report generation and download

### Additional Features (if implemented)
- [ ] Additional PPE types (vest, masks, gloves, goggles, etc.)
- [ ] Additional metadata (location, inspector name)

---

## User Flow Demonstrated

1. User uploads an image of workers on site.
2. System runs CV inference to detect helmets/no-helmets.
3. UI displays annotated image and detection summary.
4. User generates a PDF report with timestamp and recommended action.
5. Report is downloaded and ready for sharing or audit.

---

## CV & PDF Implementation Highlights

**Model Used:** [YOLOv8]

**Key Points:**
- So i first trained my YOLO model on contruction PPE then saved the "best.pt" which is the weighted result in models folder
- Now, in my backend and PPE Dectect class i leverage this trained model to detect the PPEs from an image
- the bounding boxes were drawn using cv2(openCV) with text, labels and colors

**PDF Generation:**
- ReportLab.
- Data is gotten from the frontend such as location, inspector name, detection and analysis from the result of
the model after an image has been added and the detection is complete. This reulst and meta data is then parsed
to create my report.

---

## Known Limitations

- very small/blurred people, crowded scenes
- I'd love to train the model more on larger dataset to help with detection, I would also like to improve my
report UI and /detect to be able to handle batch processing and video processing too.

---

## Repository & Deployment

**Live App URL:** [https://your-live-app-url]  (not hosted yet)
**GitHub URL:** [https://github.com/chidi5/ppe-detect]

**Setup Instructions (Example):**
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload

# Frontend
cd frontend
npm install
npm start

---

## Micro-Task 4: Architecture Explanation

**Tool:** Diagram Editor + Document Editor  
**Format:** Architecture diagram with verbal walkthrough and written documentation  
**Suggested Duration:** 15–20 minutes

### Architecture Requirements

Your diagram should show:

1. **Frontend** (React/Streamlit): Upload, preview, detection summary, PDF export.  
2. **Backend API** (FastAPI/Node): `/detect` and `/report`.  
3. **CV Inference Engine**: YOLOv8/HF model + OpenCV.  
4. **PDF Generator**: Puppeteer or ReportLab.  
5. **Optional Storage**: For images, annotated outputs, and PDFs.  
6. **Data Flow**: From image upload to detection to PDF generation.

**Example Diagram Structure (Conceptual):**

```text
┌─────────────────────┐       ┌───────────────────────┐
│   Frontend (React)  │  HTTP │    Backend API        │
│                     │ ────► │  (FastAPI)            │
│ - Upload Image      │ ◄──── │ - /detect             │
│ - View Detection    │  JSON │ - /report             │
│ - Export PDF        │       └───────────┬───────────┘
└─────────────────────┘                   │
                                          │
                     ┌────────────────────┴────────────────────┐
                     │                                         │
                     ▼                                         ▼
             ┌───────────────────┐                   ┌───────────────────┐
             │ CV Inference      │                   │ PDF Generator     │
             │ (YOLOv8 + OpenCV) │                   │ (ReportLab)       │
             └───────────────────┘                   └───────────────────┘
Architecture Documentation Template
Use the Document Editor:

# Architecture Documentation: PPE Vision Detector

## 1. System Architecture

[Reference your Diagram Editor diagram.]

**Overview:**
So from a user perspective. In the frontend an image is uploaded, with some text location and inspector name
once the analyse button is clicked, the image data is passed to the backend with the help of the api /detect this
takes the image, runs it against the model and then return the detection and analysis. This same image is also parsed to
my /annotated api to draw the necessary bounding boxes for better visualization and then returned back to the 
frontend. this then populates the anaylsis that the user can see and then enables the pdf report button to be clicked.


---

## 2. Component Breakdown

### Frontend (React/Streamlit)

| Attribute       | Details                                       |
|----------------|-----------------------------------------------|
| **Technology** | [Nextjs(React)]                              |
| **Key Views**  | Upload, Detection Results, Report Export     |

**Component Structure (Example for React):**
src/ ├── app/ │ ├── page.tsx │ ├ └── services/ └── api.ts


### Backend (FastAPI/Node)

| Attribute       | Details                                 |
|----------------|------------------------------------------|
| **Technology** | [FastAPI]                                |
| **Endpoints**  | /api/detect, /api/report, /api/annotate                       |

**File Structure (Example):**
backend/ ├── main.py ├── app/ │ ├── config.py │ └── models.py │ └── utils.py ├── models/ │ ├── best.pt │


### CV Inference

| Attribute         | Details                                         |
|------------------|-------------------------------------------------|
| **Model**        | [YOLOv8]                                        |
| **Framework**    | [Ultralytics YOLO, etc.]                        |
| **Support Libs** | OpenCV for preprocessing and annotation         |

### PDF Generator

| Attribute       | Details                             |
|----------------|--------------------------------------|
| **Tool**       | [ReportLab]                         |
| **Input**      | Detection result and analyisi, metadata, image  |
| **Output**     | Downloadable PDF report             |

---

## 3. Data Flow

### Flow 1: Image Upload & Detection

1. Frontend uploads image to `/api/detect`.  
2. Backend reads image, preprocesses for model.  
3. Inference engine runs detection and returns raw detections.  
4. Backend formats detections into structured JSON and optionally creates annotated image.  
5. Frontend displays annotated preview and detection summary.

### Flow 2: Report Generation

1. Frontend sends POST `/api/report` with detection payload and metadata.  
2. Backend composes report content (summary, tables, action).  
3. PDF generator creates a report file.  
4. Backend responds with PDF or URL.  
5. Frontend triggers download or opens report.

---

## 4. Detection Output & Annotation Details

**Detection Schema:**

| Field        | Type    | Description                   |
|-------------|---------|-------------------------------|
| class       | string  | "helmet" or "no-helmet"       |
| confidence  | float   | 0.0–1.0                       |
| bbox        | object  | Coordinates of bounding box   |

---

## 5. PDF Report Details

- Layout strategy (HTML template vs. direct drawing).  
- Sections included (header, summary, detections table, image, action).  
- How timestamps and metadata are included.

---

## 6. Key Technical Decisions

### Decision 1: Model & Framework
- **Chosen:** [Model + framework]  
- **Reason:** [Why this model is appropriate (performance, support, etc.).]

### Decision 2: PDF Tool
- **Chosen:** [Puppeteer / ReportLab]  
- **Reason:** [Explain trade-offs (layout flexibility, speed).]

### Decision 3: Image Handling
- **Chosen:** [In-memory / temporary storage / persistent storage]  
- **Reason:** [Explain simplicity vs. robustness trade-offs.]

---

## 7. Challenges & Future Improvements

### Challenges
- [Describe 1–2 technical challenges (e.g., model loading time, annotation accuracy) and how you addressed them.]

### Future Improvements
With more time, I would:
1. vest, goggles etc
2. Support batch processing or video frames
3. Add analytics and incident history dashboard
