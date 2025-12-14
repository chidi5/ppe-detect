import axios from "axios";
import type { DetectionResult } from "../types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
  timeout: 3000,
});

interface pdfResult {
  results: DetectionResult;
  location: string;
  inspector: string;
}

export const detectPPE = async (file: File): Promise<DetectionResult> => {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await api.post<DetectionResult>("/api/detect", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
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
  imageFile: File,
  pdfData: pdfResult
): Promise<void> => {
  const formData = new FormData();
  formData.append("image", imageFile);
  formData.append(
    "pdf_data",
    JSON.stringify({
      detections: pdfData.results.detections,
      analysis: pdfData.results.analysis,
      location: pdfData.location,
      inspector: pdfData.inspector,
    })
  );

  try {
    const response = await api.post("/api/report", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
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
