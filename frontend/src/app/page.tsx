"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertTriangle,
  BarChart3,
  Camera,
  CheckCircle,
  FileText,
  Loader2,
  MapPin,
  Shield,
  Upload,
  User,
  X,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
  const [showAnnotated, setShowAnnotated] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
      if (results?.annotatedImageUrl)
        URL.revokeObjectURL(results.annotatedImageUrl);
    };
  }, [preview, results]);

  const processFile = (file: File) => {
    if (preview) URL.revokeObjectURL(preview);
    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
    setResults(null);
    setError("");
    setShowAnnotated(true);
  };

  const handleDetect = async () => {
    if (!selectedFile) return;
    setIsLoading(true);
    setError("");
    try {
      const data = await detectPPE(selectedFile);
      setResults(data);
      setShowAnnotated(true);
    } catch (err) {
      setError("Detection failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (!selectedFile || !results) return;
    setIsLoading(true);
    try {
      await generatePdf(selectedFile, { results, location, inspector });
    } catch (err) {
      setError("PDF generation failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const clearImage = () => {
    if (preview) URL.revokeObjectURL(preview);
    if (results?.annotatedImageUrl)
      URL.revokeObjectURL(results.annotatedImageUrl);
    setSelectedFile(null);
    setPreview(null);
    setResults(null);
    setError("");
  };

  const complianceRate = results
    ? Math.round(
        (results.counts.helmet /
          (results.counts.helmet + results.counts.no_helmet)) *
          100
      ) || 0
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Modern Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-linear-to-br from-blue-500 to-blue-600 p-2 rounded-lg">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">
              SafetyVision AI
            </h1>
          </div>
          <p className="text-gray-600">
            AI-powered workplace safety compliance detection
          </p>
        </div>

        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50 rounded-xl shadow-sm">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="flex items-center justify-between">
              <span className="text-red-700">{error}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setError("")}
                className="h-8 w-8 p-0 hover:bg-red-100"
              >
                <X className="h-4 w-4" />
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Column - Upload & Controls */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-0 shadow-sm bg-white rounded-xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <div className="bg-blue-50 p-2 rounded-lg">
                    <Camera className="w-5 h-5 text-blue-600" />
                  </div>
                  Image Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file?.type.startsWith("image/")) processFile(file);
                  }}
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
                    isDragging
                      ? "border-blue-400 bg-blue-50"
                      : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"
                  } ${preview ? "p-2" : "p-6"}`}
                >
                  <Input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      e.target.files?.[0] && processFile(e.target.files[0])
                    }
                    className="hidden"
                  />
                  {preview ? (
                    <div className="relative group">
                      <div className="relative w-full h-64 md:h-80 overflow-hidden rounded-lg bg-gray-100">
                        <Image
                          src={preview}
                          alt="Preview"
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                      </div>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          clearImage();
                        }}
                        variant="destructive"
                        size="sm"
                        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="py-8">
                      <div className="w-20 h-20 mx-auto bg-linear-to-br from-blue-50 to-blue-100 rounded-full flex items-center justify-center mb-4">
                        <Upload className="w-8 h-8 text-blue-500" />
                      </div>
                      <p className="text-lg font-medium text-gray-800 mb-2">
                        Drag & drop or click to upload
                      </p>
                      <p className="text-sm text-gray-500">
                        Supports JPG, PNG, WebP • Max 10MB
                      </p>
                      <Button className="mt-4 bg-linear-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 border-0 shadow-sm">
                        Browse Files
                      </Button>
                    </div>
                  )}
                </div>

                {/* Inspection Details - Modern Flat Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Inspection Location
                    </label>
                    <Input
                      placeholder="e.g., Construction Site A"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="rounded-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Inspector
                    </label>
                    <Input
                      placeholder="e.g., John Smith"
                      value={inspector}
                      onChange={(e) => setInspector(e.target.value)}
                      className="rounded-none"
                    />
                  </div>
                </div>

                <Button
                  onClick={handleDetect}
                  disabled={!selectedFile || isLoading}
                  className="w-full bg-linear-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white border-0 shadow-sm h-12 rounded-lg font-medium"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Analyzing Safety Compliance...
                    </>
                  ) : (
                    <>
                      <Shield className="w-5 h-5 mr-2" />
                      Analyze PPE Compliance
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Detection Results - Annotated Image */}
            {results?.annotatedImageUrl && (
              <Card className="border-0 shadow-sm bg-white rounded-xl">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <div className="bg-green-50 p-2 rounded-lg">
                        <BarChart3 className="w-5 h-5 text-green-600" />
                      </div>
                      Detection Visualization
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAnnotated(!showAnnotated)}
                      className="text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
                    >
                      {showAnnotated ? "Hide" : "Show"} Annotations
                    </Button>
                  </div>
                </CardHeader>
                {showAnnotated && (
                  <CardContent>
                    <div className="relative w-full h-64 md:h-80 overflow-hidden rounded-lg bg-gray-100">
                      <Image
                        src={results.annotatedImageUrl}
                        alt="Annotated detection results"
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                    </div>
                  </CardContent>
                )}
              </Card>
            )}
          </div>

          {/* Right Column - Results Dashboard */}
          <div className="space-y-6 lg:col-span-2">
            {results ? (
              <>
                {/* Risk Assessment Card */}
                <Card className="border-0 shadow-sm bg-white rounded-xl">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <div className="bg-linear-to-br from-red-50 to-red-100 p-2 rounded-lg">
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                      </div>
                      Risk Assessment
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div
                      className={`p-5 rounded-xl border-2 ${
                        results.analysis.risk_level === "HIGH"
                          ? "border-red-200 bg-red-50"
                          : results.analysis.risk_level === "MEDIUM"
                          ? "border-yellow-200 bg-yellow-50"
                          : "border-green-200 bg-green-50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-gray-600">
                          RISK LEVEL
                        </span>
                        <Badge
                          className={`rounded-full px-3 py-1 font-semibold ${
                            results.analysis.risk_level === "HIGH"
                              ? "bg-red-500 text-white"
                              : results.analysis.risk_level === "MEDIUM"
                              ? "bg-yellow-500 text-white"
                              : "bg-green-500 text-white"
                          }`}
                        >
                          {results.analysis.risk_level}
                        </Badge>
                      </div>
                      <p className="text-gray-700">
                        {results.analysis.summary}
                      </p>
                    </div>

                    {/* Quick Stats */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-blue-50 p-4 rounded-xl text-center border border-blue-100">
                        <p className="text-2xl font-bold text-blue-700">
                          {results.counts.helmet}
                        </p>
                        <p className="text-xs text-blue-600 mt-1 font-medium">
                          With Helmet
                        </p>
                      </div>
                      <div className="bg-red-50 p-4 rounded-xl text-center border border-red-100">
                        <p className="text-2xl font-bold text-red-700">
                          {results.counts.no_helmet}
                        </p>
                        <p className="text-xs text-red-600 mt-1 font-medium">
                          Without Helmet
                        </p>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-xl text-center border border-gray-100">
                        <p className="text-2xl font-bold text-gray-700">
                          {results.analysis.persons}
                        </p>
                        <p className="text-xs text-gray-600 mt-1 font-medium">
                          Total Detected
                        </p>
                      </div>
                    </div>

                    {/* Compliance Progress */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-700">
                          Safety Compliance
                        </span>
                        <span className="text-xl font-bold text-gray-900">
                          {complianceRate}%
                        </span>
                      </div>
                      <div
                        className={`h-3 rounded-full overflow-hidden ${
                          complianceRate >= 80
                            ? "bg-green-100"
                            : complianceRate >= 50
                            ? "bg-yellow-100"
                            : "bg-red-100"
                        }`}
                      >
                        <div
                          className={`h-full rounded-full transition-all ${
                            complianceRate >= 80
                              ? "bg-green-500"
                              : complianceRate >= 50
                              ? "bg-yellow-500"
                              : "bg-red-500"
                          }`}
                          style={{ width: `${complianceRate}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>Low Risk</span>
                        <span>High Risk</span>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div
                      className={`flex items-center justify-between p-4 rounded-xl border ${
                        results.analysis.compliant
                          ? "border-green-200 bg-green-50"
                          : "border-red-200 bg-red-50"
                      }`}
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          Overall Status
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          {results.analysis.compliant
                            ? "Meeting safety standards"
                            : "Safety standards not met"}
                        </p>
                      </div>
                      <Badge
                        className={`rounded-full px-3 py-1 ${
                          results.analysis.compliant
                            ? "bg-green-100 text-green-800 border-green-200"
                            : "bg-red-100 text-red-800 border-red-200"
                        }`}
                      >
                        {results.analysis.compliant ? (
                          <>
                            <CheckCircle className="w-4 h-4 mr-1" /> COMPLIANT
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 mr-1" /> VIOLATION
                          </>
                        )}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                {/* Recommendations Card */}
                {results.analysis.recommendations?.length > 0 && (
                  <Card className="border-0 shadow-sm bg-white rounded-xl">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <div className="bg-orange-50 p-2 rounded-lg">
                          <AlertTriangle className="w-5 h-5 text-orange-500" />
                        </div>
                        Action Required
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {results.analysis.recommendations.map((rec, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-3 p-3 bg-orange-50 border border-orange-100 rounded-lg"
                          >
                            <div className="flex-shrink-0 w-6 h-6 bg-orange-500 text-white rounded-md flex items-center justify-center text-sm font-bold">
                              {idx + 1}
                            </div>
                            <span className="text-sm text-gray-700">{rec}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Report Actions */}
                <div className="space-y-3">
                  <Button
                    onClick={handleGeneratePdf}
                    disabled={isLoading}
                    className="w-full bg-linear-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white border-0 h-12 rounded-md font-medium"
                  >
                    <FileText className="w-5 h-5 mr-2" />
                    Generate Safety Report
                  </Button>
                </div>
              </>
            ) : (
              <Card className="border-0 shadow-sm bg-white rounded-xl">
                <CardContent className="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <div className="w-16 h-16 mx-auto bg-linear-to-br from-gray-50 to-gray-100 rounded-full flex items-center justify-center mb-4">
                    <Shield className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">
                    Ready for Analysis
                  </h3>
                  <p className="text-gray-500 text-sm">
                    Upload an image to begin safety inspection and compliance
                    analysis
                  </p>
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-100 w-full">
                    <p className="text-sm text-blue-700 font-medium mb-1">
                      Tip:
                    </p>
                    <p className="text-xs text-blue-600">
                      Ensure clear visibility of workers for accurate PPE
                      detection
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {results && (
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between text-sm text-gray-500">
              <div className="flex items-center gap-4">
                <span>Analysis ID: #{Date.now().toString().slice(-6)}</span>
                <span>•</span>
                <span>
                  Processed:{" "}
                  {new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span>AI Model: Active</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
