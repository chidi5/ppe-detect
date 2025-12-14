"use client";

import {
  AlertTriangle,
  Camera,
  FileText,
  Loader2,
  MapPin,
  Shield,
  TrendingUp,
  Upload,
  User,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { detectPPE, generatePdf } from "./services/api";
import { DetectionResult } from "./types";

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [results, setResults] = useState<DetectionResult | null>(null);
  const [location, setLocation] = useState("");
  const [inspector, setInspector] = useState("");
  const [error, setError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
    setResults(null);
    setError("");
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      processFile(file);
    }
  };

  const handleDetect = async () => {
    if (!selectedFile) return;
    setIsLoading(true);
    setError("");
    try {
      const data = await detectPPE(selectedFile);
      setResults(data);
      console.log("Detection Results:", data);
    } catch (err) {
      console.error(err);
      setError("Detection failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (!selectedFile || !results) return;
    setIsLoading(true);
    setError("");
    try {
      await generatePdf(selectedFile, {
        results,
        location,
        inspector,
      });
    } catch (err) {
      setError("PDF generation failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const clearImage = () => {
    setSelectedFile(null);
    setPreview(null);
    setResults(null);
    setError("");
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case "LOW":
        return "text-green-600";
      case "MEDIUM":
        return "text-yellow-600";
      case "HIGH":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level) {
      case "LOW":
        return <Shield className="w-12 h-12 text-green-500" />;
      case "MEDIUM":
        return <AlertTriangle className="w-12 h-12 text-yellow-500" />;
      case "HIGH":
        return <AlertTriangle className="w-12 h-12 text-red-500" />;
      default:
        return <Shield className="w-12 h-12 text-gray-400" />;
    }
  };

  const complianceRate = results
    ? Math.round((results.counts.helmets / results.counts.total) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-none shadow-xs p-6 md:p-8 mb-8 border border-gray-100">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="bg-linear-to-br from-blue-600 to-indigo-600 p-4 rounded-xl shadow-lg">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold bg-linear-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  PPE Safety Detector
                </h1>
                <p className="text-gray-600 mt-1">
                  AI-powered workplace safety compliance system
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-lg">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-blue-700">
                System Active
              </span>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4 mb-6 shadow-md animate-[slideDown_0.3s_ease-out]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-red-700">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
              <button
                onClick={() => setError("")}
                className="text-red-400 hover:text-red-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left - Upload Section */}
          <div className="space-y-6">
            <div className="bg-white rounded-none shadow-xs p-6 border border-gray-100">
              <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
                <Camera className="w-6 h-6 text-blue-600" />
                Image Upload
              </h2>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-300 ${
                  isDragging
                    ? "border-blue-500 bg-blue-50 scale-105"
                    : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {preview ? (
                  <div className="relative group">
                    <img
                      src={preview}
                      alt="Preview"
                      className="max-h-80 mx-auto rounded-md shadow-xs transition-transform group-hover:scale-105"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        clearImage();
                      }}
                      className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <div className="absolute inset-0 bg-black/10  group-hover:bg-opacity-10 transition-all rounded-lg flex items-center justify-center">
                      <span className="text-white font-medium opacity-0 group-hover:opacity-100">
                        Click to change
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`transition-transform ${
                      isDragging ? "scale-110" : ""
                    }`}
                  >
                    <div className="w-20 h-20 mx-auto bg-linear-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mb-4">
                      <Upload className="w-10 h-10 text-blue-600" />
                    </div>
                    <p className="text-gray-700 font-semibold text-lg">
                      {isDragging
                        ? "Drop image here"
                        : "Click to upload or drag & drop"}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      Supports JPG, PNG, WebP (Max 10MB)
                    </p>
                  </div>
                )}
              </div>

              {/* Metadata Inputs */}
              <div className="mt-6 space-y-4">
                <div className="group">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Location
                  </label>
                  <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl border border-gray-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200 transition-all">
                    <MapPin className="w-5 h-5 text-gray-400 group-focus-within:text-blue-600" />
                    <input
                      type="text"
                      placeholder="e.g., Construction Site A, Floor 3"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-gray-700 placeholder-gray-400"
                    />
                  </div>
                </div>

                <div className="group">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Inspector Name
                  </label>
                  <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl border border-gray-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200 transition-all">
                    <User className="w-5 h-5 text-gray-400 group-focus-within:text-blue-600" />
                    <input
                      type="text"
                      placeholder="e.g., John Smith"
                      value={inspector}
                      onChange={(e) => setInspector(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-gray-700 placeholder-gray-400"
                    />
                  </div>
                </div>
              </div>

              {/* Analyze Button */}
              <button
                onClick={handleDetect}
                disabled={!selectedFile || isLoading}
                className="w-full mt-6 bg-linear-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>Analyzing Image...</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-6 h-6" />
                    <span>Detect PPE Compliance</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right - Results Section */}
          <div className="space-y-6">
            {results ? (
              <div className="animate-[fadeIn_0.5s_ease-out]">
                {/* Risk Assessment Card */}
                <div className="bg-white rounded-none shadow-xs p-6 border border-gray-100 mb-6">
                  <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-blue-600" />
                    Safety Assessment
                  </h2>

                  <div
                    className={`bg-linear-to-r ${getRiskColor(
                      results.analysis.risk_level
                    )} text-white p-6 rounded-none mb-6 shadow-lg`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium opacity-90 mb-1">
                          RISK LEVEL
                        </p>
                        <p className="text-3xl font-bold mb-2">
                          {results.analysis.risk_level}
                        </p>
                        <p className="text-sm opacity-95">
                          {results.analysis.summary}
                        </p>
                      </div>
                      <div className="ml-4">
                        {getRiskIcon(results.analysis.risk_level)}
                      </div>
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-linear-to-br from-blue-50 to-blue-100 p-5 rounded-xl border border-blue-200 text-center transform transition-transform hover:scale-105">
                      <p className="text-3xl font-bold text-blue-700 mb-1">
                        {results.counts.helmets}
                      </p>
                      <p className="text-xs font-medium text-blue-600 uppercase">
                        With Helmet
                      </p>
                    </div>
                    <div className="bg-linear-to-br from-red-50 to-red-100 p-5 rounded-xl border border-red-200 text-center transform transition-transform hover:scale-105">
                      <p className="text-3xl font-bold text-red-700 mb-1">
                        {results.counts.no_helmets}
                      </p>
                      <p className="text-xs font-medium text-red-600 uppercase">
                        Without Helmet
                      </p>
                    </div>
                    <div className="bg-linear-to-br from-gray-50 to-gray-100 p-5 rounded-xl border border-gray-200 text-center transform transition-transform hover:scale-105">
                      <p className="text-3xl font-bold text-gray-700 mb-1">
                        {results.counts.total}
                      </p>
                      <p className="text-xs font-medium text-gray-600 uppercase">
                        Total Workers
                      </p>
                    </div>
                  </div>

                  {/* Compliance Progress */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">
                        Compliance Rate
                      </span>
                      <span className="text-2xl font-bold text-gray-800">
                        {complianceRate}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-1000 ease-out ${
                          complianceRate >= 90
                            ? "bg-linear-to-r from-green-500 to-green-600"
                            : complianceRate >= 70
                            ? "bg-linear-to-r from-yellow-500 to-orange-500"
                            : "bg-linear-to-r from-red-500 to-red-600"
                        }`}
                        style={{ width: `${complianceRate}%` }}
                      />
                    </div>
                  </div>

                  {/* Compliance Badge */}
                  <div
                    className={`flex items-center justify-between p-4 rounded-none ${
                      results.analysis.compliant
                        ? "bg-green-50 border border-green-200"
                        : "bg-red-50 border border-red-200"
                    }`}
                  >
                    <span className="font-medium text-gray-700">
                      Overall Status
                    </span>
                    <span
                      className={`px-4 py-2 rounded-lg font-bold text-sm ${
                        results.analysis.compliant
                          ? "bg-green-500 text-white"
                          : "bg-red-500 text-white"
                      }`}
                    >
                      {results.analysis.compliant
                        ? "✓ COMPLIANT"
                        : "✗ NON-COMPLIANT"}
                    </span>
                  </div>
                </div>

                {/* Recommendations */}
                {results.analysis.recommendations.length > 0 && (
                  <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100 mb-6">
                    <h3 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-orange-500" />
                      Action Items
                    </h3>
                    <ul className="space-y-3">
                      {results.analysis.recommendations.map((rec, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 p-3 bg-orange-50 rounded-lg border border-orange-100 hover:bg-orange-100 transition-colors"
                        >
                          <span className="shrink-0 w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                            {idx + 1}
                          </span>
                          <span className="text-gray-700 leading-relaxed">
                            {rec}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* PDF Button */}
                <button
                  onClick={handleGeneratePdf}
                  className="w-full bg-linear-to-r from-green-600 to-emerald-600 text-white py-4 rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 transition-all duration-300 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  <FileText className="w-6 h-6" />
                  <span>Generate PDF Report</span>
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-none shadow-xs p-12 text-center border border-gray-100">
                <div className="w-24 h-24 mx-auto bg-linear-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6">
                  <Shield className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-700 mb-3">
                  Ready for Analysis
                </h3>
                <p className="text-gray-500 max-w-sm mx-auto">
                  Upload an image and click "Detect PPE Compliance" to begin
                  your safety inspection
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <div className="inline-flex items-center gap-2 bg-white px-6 py-3 rounded-full shadow-md border border-gray-100">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-600">
              PPE Safety Detector v2.0 • AI-Powered Safety Compliance
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
