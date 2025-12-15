from ultralytics import YOLO # type: ignore
from PIL import Image # type: ignore
import cv2 # type: ignore
import numpy as np # type: ignore
import time
from typing import List, Dict, Tuple
from app.config import settings


class PPE_Detector:
    def __init__(self, model_path: str=settings.MODEL_PATH, conf_thresh: float=0.25):
        self.model = YOLO(model_path)
        self.conf_thresh = conf_thresh
        self.model_classes = {
            0: 'Hardhat', 
            1: 'Mask', 
            2: 'NO-Hardhat', 
            3: 'NO-Mask', 
            4: 'NO-Safety Vest', 
            5: 'Person', 
            6: 'Safety Cone', 
            7: 'Safety Vest', 
            8: 'machinery', 
            9: 'vehicle'
        }
        
        # Mapping from model classes to your application classes
        self.class_mapping = {
            'Hardhat': 'helmet',
            'NO-Hardhat': 'no_helmet',
            'Mask': 'mask',
            'NO-Mask': 'no_mask',
            'Safety Vest': 'vest',
            'NO-Safety Vest': 'no_vest',
            'Person': 'person',
            'Safety Cone': 'safety_cone',
            'machinery': 'machinery',
            'vehicle': 'vehicle'
        }

    def _get_mapped_label(self, cls_id: int) -> str:
        """Convert model class ID to mapped label"""
        model_label = self.model_classes.get(cls_id, f"class_{cls_id}")
        mapped_label = self.class_mapping.get(model_label, model_label.lower().replace(' ', '_'))
        return mapped_label

    def detect_ppe(self, image_bytes) -> Tuple[List[Dict], Dict]:
        start_time = time.time()

        # Open image
        image = Image.open(image_bytes).convert("RGB")
        width, height = image.size

        results = self.model(image, conf=self.conf_thresh)[0]
        detections = []

        if results.boxes is not None:
            for box in results.boxes:
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                cls_id = int(box.cls[0].cpu().numpy())
                confidence = float(box.conf[0].cpu().numpy())
                
                # Get original and mapped labels
                original_label = self.model_classes.get(cls_id, f"class_{cls_id}")
                mapped_label = self._get_mapped_label(cls_id)
                
                detections.append({
                    "xmin": float(x1),
                    "ymin": float(y1),
                    "xmax": float(x2),
                    "ymax": float(y2),
                    "class_id": cls_id,  
                    "confidence": confidence,
                    "label": mapped_label,  # Use mapped label
                    "original_label": original_label  # Keep original for reference
                })

        inference_time = time.time() - start_time

        print(f"Detection completed in {inference_time:.3f} seconds with {len(detections)} detections.")
        for det in detections:
            print(f"  - {det['original_label']} -> {det['label']}: confidence={det['confidence']:.2f}")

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

        # Colors for mapped labels
        colors = {
            "helmet": (0, 255, 0),           # Green
            "no_helmet": (0, 0, 255),        # Red
            "mask": (255, 0, 0),             # Blue
            "no_mask": (255, 0, 128),        # Purple
            "vest": (255, 255, 0),           # Cyan
            "no_vest": (255, 128, 0),        # Orange
            "person": (128, 255, 128),       # Light Green
            "safety_cone": (0, 165, 255),    # Orange
            "machinery": (128, 128, 128),    # Gray
            "vehicle": (64, 64, 64)          # Dark Gray
        }

        # Calculate counts outside the loop
        helmet_count = sum(1 for det in detections if det["label"] == "helmet")
        no_helmet_count = sum(1 for det in detections if det["label"] == "no_helmet")
        person_count = sum(1 for det in detections if det["label"] == "person")
        vest_count = sum(1 for det in detections if det["label"] == "vest")
        
        summary = f"Helmets: {helmet_count} | No Helmets: {no_helmet_count} | Persons: {person_count} | Vests: {vest_count}"

        for detection in detections:
            x1, y1, x2, y2 = detection["xmin"], detection["ymin"], detection["xmax"], detection["ymax"]
            label = detection["label"]
            confidence = detection["confidence"]
            color = colors.get(label, (255, 255, 255))
            
            # Draw bounding box
            cv2.rectangle(annotated_frame, (int(x1), int(y1)), (int(x2), int(y2)), color, 3)
            
            # Draw label with confidence
            label_text = f"{label} {confidence:.2f}"
            
            # Get text size for background
            (text_width, text_height), baseline = cv2.getTextSize(
                label_text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2
            )
            
            # Draw background rectangle for text
            cv2.rectangle(
                annotated_frame,
                (int(x1), int(y1) - text_height - 10),
                (int(x1) + text_width, int(y1)),
                color,
                -1
            )
            
            # Draw text
            cv2.putText(
                annotated_frame, 
                label_text, 
                (int(x1), int(y1) - 5), 
                cv2.FONT_HERSHEY_SIMPLEX, 
                0.6, 
                (0, 0, 0),  # Black text
                2
            )

        # Add summary text with background
        summary_y = 40
        (summary_width, summary_height), baseline = cv2.getTextSize(
            summary, cv2.FONT_HERSHEY_SIMPLEX, 1, 2
        )
        cv2.rectangle(
            annotated_frame,
            (5, 5),
            (15 + summary_width, 15 + summary_height),
            (0, 0, 0),
            -1
        )
        cv2.putText(
            annotated_frame, 
            summary, 
            (10, summary_y), 
            cv2.FONT_HERSHEY_SIMPLEX, 
            1, 
            (255, 255, 255), 
            2
        )

        return Image.fromarray(annotated_frame)
    
    def create_analysis(self, detections: List[Dict]) -> Dict:
        # Count using mapped labels
        helmet_count = sum(1 for det in detections if det["label"] == "helmet")
        no_helmet_count = sum(1 for det in detections if det["label"] == "no_helmet")
        person_count = sum(1 for det in detections if det["label"] == "person")
        vest_count = sum(1 for det in detections if det["label"] == "vest")
        no_vest_count = sum(1 for det in detections if det["label"] == "no_vest")
        mask_count = sum(1 for det in detections if det["label"] == "mask")
        no_mask_count = sum(1 for det in detections if det["label"] == "no_mask")
        
        # Calculate persons: helmet + no_helmet OR use person detections
        helmet_based_persons = helmet_count + no_helmet_count
        total_persons = max(helmet_based_persons, person_count)

        # Determine risk level based on helmet compliance
        if total_persons == 0:
            risk_level = "LOW"
            summary = "No persons detected"
        elif no_helmet_count == 0 and helmet_count > 0:
            risk_level = "LOW"
            summary = f"All {helmet_count} persons are wearing helmets"
        elif helmet_count == 0 and no_helmet_count > 0:
            risk_level = "HIGH"
            summary = f"No helmets detected - {no_helmet_count} persons without helmets"
        elif no_helmet_count > 0:
            compliance_ratio = helmet_count / total_persons if total_persons > 0 else 0
            if compliance_ratio >= 0.8:
                risk_level = "MEDIUM"
                summary = f"Most persons wearing helmets ({helmet_count}/{total_persons})"
            elif compliance_ratio >= 0.5:
                risk_level = "MEDIUM"
                summary = f"Mixed compliance - {no_helmet_count} persons without helmets"
            else:
                risk_level = "HIGH"
                summary = f"Poor compliance - {no_helmet_count} persons without helmets"
        else:
            risk_level = "LOW"
            summary = "All detected persons are wearing helmets"
        
        violations = []
        recommendations = []

        # Check helmet compliance
        if no_helmet_count > 0:
            violations.append(f"{no_helmet_count} person(s) without helmets")
            recommendations.append("Ensure all personnel wear helmets at all times.")
            recommendations.append("Conduct regular safety training sessions.")
        
        # Check vest compliance
        if no_vest_count > 0:
            violations.append(f"{no_vest_count} person(s) without safety vests")
            recommendations.append("Ensure all personnel wear high-visibility safety vests.")

        if helmet_count > 0:
            recommendations.append("Maintain current helmet compliance.")
            
        if vest_count > 0:
            recommendations.append("Continue enforcing safety vest usage.")

        return {
            "persons": total_persons,
            "helmets": helmet_count,
            "no_helmets": no_helmet_count,
            "vests": vest_count,
            "no_vests": no_vest_count,
            "masks": mask_count,
            "no_masks": no_mask_count,
            "risk_level": risk_level,
            "summary": summary,
            "compliant": no_helmet_count == 0 and helmet_count > 0,
            "violations": violations,
            "recommendations": recommendations,
            "reasoning": [
                f"Detected {helmet_count} person(s) with helmets" if helmet_count > 0 else "No helmets detected",
                f"Detected {no_helmet_count} person(s) without helmets" if no_helmet_count > 0 else "All persons wearing helmets",
                f"Detected {vest_count} safety vest(s)" if vest_count > 0 else "No safety vests detected"
            ]
        }