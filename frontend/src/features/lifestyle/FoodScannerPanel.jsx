import { useEffect, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCamera,
  FiCheck,
  FiCpu,
  FiInfo,
  FiLoader,
  FiRefreshCw,
  FiTrash2,
  FiUpload,
  FiX,
} from "react-icons/fi";
import { avenourApi, extractApiError } from "../../services/api";

export function FoodScannerPanel({ onApplyNutrition, onClose }) {
  const fileInputRef = useRef(null);
  const cameraFallbackInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const selectFile = (file) => {
    if (!file) return;
    setAnalysisError(null);
    setCameraError(null);
    setAnalysisResult(null);
    setSelectedFile(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      stopCamera();
      selectFile(file);
    }
    e.target.value = "";
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    setAnalysisError(null);

    if (!navigator?.mediaDevices?.getUserMedia) {
      // Fallback for devices without getUserMedia support
      cameraFallbackInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setCameraError(
        "Camera access was unavailable or denied. You can upload an image from your device instead."
      );
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], `food-scan-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        stopCamera();
        selectFile(capturedFile);
      },
      "image/jpeg",
      0.9
    );
  };

  const handleRemoveImage = () => {
    stopCamera();
    setSelectedFile(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setAnalysisResult(null);
    setAnalysisError(null);
  };

  const handleAnalyzeFood = async () => {
    if (!selectedFile || analyzing) return;
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const data = await avenourApi.analyzeFoodImage(selectedFile);
      setAnalysisResult(data);
      onApplyNutrition({
        food_name: data.summary_food_name,
        quantity: data.estimated_serving_quantity,
        calories: data.estimated_calories,
        protein_g: data.estimated_protein_g,
        carbs_g: data.estimated_carbs_g,
        fat_g: data.estimated_fat_g,
      });
    } catch (err) {
      setAnalysisError(
        extractApiError(err, "Unable to analyze food image right now.")
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="rounded-xl border border-cyan-500/35 bg-charcoal-950/85 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <FiCamera className="h-4 w-4 text-cyan-400" />
          <div>
            <h5 className="text-xs font-semibold text-white">
              AI Food Scanner (Gemini Vision)
            </h5>
            <p className="text-[11px] text-slate-400">
              Upload or capture a meal photo to pre-fill estimated nutrition
              values for your review.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          aria-label="Close food scanner"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-charcoal-800 hover:text-slate-100"
        >
          <FiX className="h-4 w-4" />
        </button>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={cameraFallbackInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Upload / Camera Controls */}
      {!previewUrl && !cameraOpen && (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary text-xs"
          >
            <FiUpload className="h-3.5 w-3.5 text-cyan-400" />
            Upload Food Image
          </button>
          <button
            type="button"
            onClick={handleOpenCamera}
            className="btn-secondary text-xs"
          >
            <FiCamera className="h-3.5 w-3.5 text-cyan-400" />
            Use Camera
          </button>
        </div>
      )}

      {cameraError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-950/20 p-3 text-xs text-amber-200">
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Live Camera Viewfinder */}
      {cameraOpen && (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-slate-700 bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="max-h-64 w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCapturePhoto}
              className="btn-primary text-xs"
            >
              <FiCamera className="h-3.5 w-3.5" />
              Capture Photo
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="btn-secondary text-xs"
            >
              Cancel Camera
            </button>
          </div>
        </div>
      )}

      {/* Image Preview + Actions */}
      {previewUrl && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 items-start">
          <div className="sm:col-span-5 overflow-hidden rounded-xl border border-slate-700/80 bg-black/60">
            <img
              src={previewUrl}
              alt="Selected meal preview"
              className="max-h-52 w-full object-cover"
            />
          </div>

          <div className="sm:col-span-7 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleAnalyzeFood}
                disabled={analyzing}
                className="btn-primary text-xs"
              >
                {analyzing ? (
                  <FiLoader className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FiCpu className="h-3.5 w-3.5" />
                )}
                {analyzing ? "Analyzing Food..." : "Analyze Food"}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={analyzing}
                className="btn-secondary text-xs"
              >
                <FiRefreshCw className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={handleRemoveImage}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50"
              >
                <FiTrash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>

            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
              <FiInfo className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
              <span>
                Image analysis provides visual nutrition estimates only and cannot
                measure exact food weight or hidden ingredients. Review and adjust
                values before saving.
              </span>
            </p>
          </div>
        </div>
      )}

      {analysisError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{analysisError}</span>
        </div>
      )}

      {/* AI Analysis Breakdown */}
      {analysisResult && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/15 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
              <FiCheck className="h-3.5 w-3.5" />
              AI-Estimated Nutrition Populated in Form Below
            </span>
            <button
              type="button"
              onClick={() =>
                onApplyNutrition({
                  food_name: analysisResult.summary_food_name,
                  quantity: analysisResult.estimated_serving_quantity,
                  calories: analysisResult.estimated_calories,
                  protein_g: analysisResult.estimated_protein_g,
                  carbs_g: analysisResult.estimated_carbs_g,
                  fat_g: analysisResult.estimated_fat_g,
                })
              }
              className="text-[11px] font-medium text-cyan-400 hover:underline"
            >
              Re-apply Combined Meal
            </button>
          </div>

          <p className="text-[11px] text-slate-300">
            {analysisResult.estimation_notes}
          </p>

          {analysisResult.items?.length > 1 && (
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Detected Food Items ({analysisResult.items.length})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {analysisResult.items.map((item, idx) => (
                  <div
                    key={`${item.food_name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-charcoal-900/90 px-3 py-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-100">
                        {item.food_name}
                      </p>
                      <p className="truncate text-slate-400">
                        {item.estimated_serving_quantity} |{" "}
                        {item.estimated_calories ?? "?"} kcal
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onApplyNutrition({
                          food_name: item.food_name,
                          quantity: item.estimated_serving_quantity,
                          calories: item.estimated_calories,
                          protein_g: item.estimated_protein_g,
                          carbs_g: item.estimated_carbs_g,
                          fat_g: item.estimated_fat_g,
                        })
                      }
                      className="shrink-0 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 text-[10px] font-medium text-cyan-300 hover:bg-cyan-500/20"
                    >
                      Use Item
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
