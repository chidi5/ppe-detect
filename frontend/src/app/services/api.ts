import axios from "axios";
import type { DetectionResult } from "../types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
});

interface pdfResult {
  results: DetectionResult;
  location: string;
  inspector: string;
}

interface DetectionResultWithImage extends DetectionResult {
  annotatedImageUrl: string;
}

export const detectPPE = async (
  file: File
): Promise<DetectionResultWithImage> => {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const detectionResponse = await api.post<DetectionResult>(
      "/api/detect",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    const annotationResponse = await api.post("/api/annotate", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      responseType: "blob",
    });

    const imageBlob = new Blob([annotationResponse.data], {
      type: "image/jpeg",
    });
    const annotatedImageUrl = URL.createObjectURL(imageBlob);

    return {
      ...detectionResponse.data,
      annotatedImageUrl,
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `API Error: ${
          error.response?.data?.message || error.message || "Detection failed"
        }`
      );
    }
    throw new Error("An unexpected error occurred");
  }
};

export const generatePdf = async (
  file: File,
  data: pdfResult
): Promise<void> => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append(
    "data",
    JSON.stringify({
      detections: data.results.detections,
      analysis: data.results.analysis,
      location: data.location,
      inspector: data.inspector,
    })
  );

  try {
    const response = await api.post("/api/report", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      responseType: "blob",
    });

    const url = window.URL.createObjectURL(
      new Blob([response.data], { type: "application/pdf" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `ppe_report-${Date.now()}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `API Error: ${
          error.response?.data?.message ||
          error.message ||
          "PDF generation failed"
        }`
      );
    }
    throw new Error("An unexpected error occurred");
  }
};
