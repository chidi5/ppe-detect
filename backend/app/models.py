from ultralytics import YOLO # type: ignore
from PIL import Image # type: ignore
import cv2 # type: ignore
import numpy as np # type: ignore
import time
from typing import List, Dict, Tuple


class PPE_Detector:
    def __init__(self, model_path: str="models/best.pt", conf_thresh: float=0.25):
        self.model = YOLO(model_path)
        self.conf_thresh = conf_thresh
        self.class_names = {0: "helmet", 1: "no_helmet", 2: "mask", 3: "vest", 4: "googles", 5: "gloves", 6: "safety_shoe"}

    def detect_ppe(self, image_bytes) -> Tuple[List[Dict], Dict]:
        start_time = time.time()

        #open image
        image = Image.open(image_bytes).convert("RGB")
        image_np = np.array(image)

        results = self.model(image_np, conf=self.conf_thresh)[0]
        detections = []
        height, width = image_np.shape[:2]

        if results.boxes is not None:
            for box in results.boxes:
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                cls_id = int(box.cls[0].cpu().numpy())
                confidence = float(box.conf[0].cpu().numpy())
                label=self.class_names.get(cls_id, f"class_{cls_id}")
                detections.append({
                    "xmin": float(x1),
                    "ymin": float(y1),
                    "xmax": float(x2),
                    "ymax": float(y2),
                    "class_id": cls_id,  
                    "confidence": confidence,
                    "label": label,
                })

        inference_time = time.time() - start_time

        return detections, {
            "inference_time": round(inference_time, 3),
            "width": width,
            "height": height
        }
    
    def annotate_image(self, image_bytes) -> bytes:
        image = Image.open(image_bytes).convert("RGB")
        image_np = np.array(image)

        detections = self.detect_ppe(image_bytes)[0]

        annotated_frame = image_np.copy()

        colors = {
            "helmet": (0, 255, 0),
            "no_helmet": (0, 0, 255),
            "mask": (255, 0, 0),
            "vest": (255, 255, 0),
            "googles": (0, 255, 255),
            "gloves": (255, 0, 255),
            "safety_shoe": (128, 0, 128)
        }

        # Calculate counts outside the loop
        helmet_count = sum(1 for det in detections if det["label"] == "helmet")
        no_helmet_count = sum(1 for det in detections if det["label"] == "no_helmet")
        summary = f"Helmets: {helmet_count} | No Helmets: {no_helmet_count}"

        for detection in detections:
            x1, y1, x2, y2 = detection["xmin"], detection["ymin"], detection["xmax"], detection["ymax"]
            label = detection["label"]
            color = colors.get(label, (255, 255, 255))
            cv2.rectangle(annotated_frame, (int(x1), int(y1)), (int(x2), int(y2)), color, 2)
            cv2.putText(annotated_frame, label, (int(x1), int(y1) - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

        # Add summary text once, outside the loop
        cv2.putText(annotated_frame, summary, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)

        return Image.fromarray(annotated_frame)
    
    def create_analysis(self, detections: List[Dict]) -> Dict:
        helmet_count = sum(1 for det in detections if det["label"] == "helmet")
        no_helmet_count = sum(1 for det in detections if det["label"] == "no_helmet")
        total_persons = helmet_count + no_helmet_count

        #Determine risk level
        if total_persons == 0:
            risk_level = "LOW"
            summary = "No persons detected"
        elif no_helmet_count == 0:
            risk_level = "LOW"
            summary = "All persons are wearing helmets"
        elif helmet_count == 0:
            risk_level = "HIGH"
            summary = "No persons are wearing helmets"
        else:
            compliance_ratio = helmet_count / total_persons
            if compliance_ratio >= 0.8:
                risk_level = "LOW"
                summary = "Most persons are wearing helmets"
            elif compliance_ratio >= 0.5:
                risk_level = "MEDIUM"
                summary = "Some persons are not wearing helmets"
            else:
                risk_level = "HIGH"
                summary = f"{no_helmet_count} persons are not wearing helmets"
        
        violations =[]
        recommendations = []

        if no_helmet_count > 0:
            violations.append(f"{no_helmet_count} persons without helmets")
            recommendations.append("Ensure all personnel wear helmets at all times.")
            recommendations.append("Conduct regular safety training sessions.")

        if helmet_count > 0:
            recommendations.append("Maintain current helmet compliance.")

        return {
            "persons": total_persons,
            "helmets": helmet_count,
            "no_helmets": no_helmet_count,
            "risk_level": risk_level,
            "summary": summary,
            "compliant": no_helmet_count == 0,
            "violations": violations,
            "recommendations": recommendations,
            "reasoning": [
                f"Detected {helmet_count} helmets" if helmet_count > 0 else "No helmets detected",
                f"Detected {no_helmet_count} persons without helmets" if no_helmet_count > 0 else "All persons are wearing helmets and compliant"
            ]
        }