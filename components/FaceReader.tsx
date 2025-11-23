"use client";

import { useEffect, useRef, useState } from "react";

// MediaPipe is loaded via CDN scripts dynamically in this component.
// We declare minimal types for the global objects to keep TypeScript happy.
// These are runtime-provided by the external scripts.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const FaceDetection: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const Camera: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const drawingUtils: any;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script ${src}`));
    document.head.appendChild(script);
  });
}

export default function FaceReader() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<string>("Initializing...");
  const [running, setRunning] = useState<boolean>(false);

  useEffect(() => {
    let camera: any | null = null;
    let faceDetection: any | null = null;
    let cancelled = false;

    async function init() {
      try {
        setStatus("Loading libraries...");
        // Load MediaPipe scripts from CDN
        await Promise.all([
          loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/face_detection.js"),
          loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js"),
          loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js"),
        ]);
        if (cancelled) return;

        setStatus("Starting camera...");

        // Initialize FaceDetection solution
        faceDetection = new FaceDetection.FaceDetection({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`,
        });
        faceDetection.setOptions({
          model: 'short', // 'short' (fast) or 'full'
          minDetectionConfidence: 0.5,
        });

        const onResults = (results: any) => {
          const canvas = canvasRef.current;
          const video = videoRef.current;
          if (!canvas || !video) return;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          // match canvas to video size
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          // Draw mirrored video background
          ctx.save();
          ctx.scale(-1, 1);
          ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
          ctx.restore();

          // Draw detections
          if (results.detections && results.detections.length) {
            for (const det of results.detections) {
              const bbox = det.locationData?.relativeBoundingBox;
              if (!bbox) continue;
              const x = (1 - (bbox.xCenter + bbox.width / 2)) * canvas.width; // mirrored
              const y = bbox.yCenter * canvas.height - (bbox.height * canvas.height) / 2;
              const w = bbox.width * canvas.width;
              const h = bbox.height * canvas.height;

              // Bounding box
              ctx.strokeStyle = '#22c55e';
              ctx.lineWidth = 3;
              ctx.strokeRect(x, y, w, h);

              // Confidence label
              const score = det.score?.[0] ?? 0;
              const label = `Face ${(score * 100).toFixed(0)}%`;
              ctx.fillStyle = 'rgba(34,197,94,0.85)';
              ctx.fillRect(x, Math.max(y - 24, 0), ctx.measureText(label).width + 10, 22);
              ctx.fillStyle = '#0b1e11';
              ctx.font = '14px system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial';
              ctx.fillText(label, x + 5, Math.max(y - 8, 14));
            }
          }
        };

        faceDetection.onResults(onResults);

        const videoEl = videoRef.current!;
        camera = new Camera(videoEl, {
          onFrame: async () => {
            if (!faceDetection) return;
            await faceDetection.send({ image: videoEl });
          },
          width: 720,
          height: 540,
        });
        await camera.start();

        setRunning(true);
        setStatus("Camera running. Detecting faces...");
      } catch (err: unknown) {
        console.error(err);
        setStatus((err as Error).message || "Failed to initialize.");
      }
    }

    init();

    return () => {
      cancelled = true;
      try {
        if (camera && camera.stop) camera.stop();
      } catch {}
    };
  }, []);

  return (
    <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: 720, maxWidth: '100%' }}>
        <video ref={videoRef} playsInline style={{ display: 'none' }} />
        <canvas ref={canvasRef} style={{ width: '100%', borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }} />
        <div style={{ position: 'absolute', left: 12, bottom: 12, background: 'rgba(0,0,0,0.55)', color: 'white', padding: '6px 10px', borderRadius: 8, fontSize: 12 }}>
          {status}
        </div>
        {!running && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#374151', background: 'rgba(255,255,255,0.6)', borderRadius: 12 }}>
            Grant camera permission to start
          </div>
        )}
      </div>
    </div>
  );
}
