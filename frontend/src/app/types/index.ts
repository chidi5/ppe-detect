export interface Detection {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  confidence: number;
  class_id: string;
  label: string;
}

export interface Analysis {
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  summary: string;
  recommendations: string[];
  violations: string[];
  reasoning: string[];
  grouped_counts: {
    persons: number;
    helmets: number;
    no_helmets: number;
  };
  compliant: boolean;
}

export interface DetectionResult {
  success: boolean;
  detections: Detection[];
  analysis: Analysis;
  counts: {
    helmets: number;
    no_helmets: number;
    total: number;
  };
  image_size: {
    width: number;
    height: number;
  };
  timestamp: string;
}
