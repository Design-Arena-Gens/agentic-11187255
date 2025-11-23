import FaceReader from "../components/FaceReader";

export default function Page() {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Face Reader</h1>
        <a href="https://developers.google.com/mediapipe/solutions/vision/face_detection" target="_blank" rel="noreferrer" style={{ color: '#2563eb', textDecoration: 'none', fontSize: 14 }}>About Face Detection</a>
      </header>
      <div style={{ padding: 16, display: 'flex', flex: 1 }}>
        <FaceReader />
      </div>
      <footer style={{ padding: 12, fontSize: 12, color: '#6b7280', textAlign: 'center', borderTop: '1px solid #e5e7eb' }}>
        Uses MediaPipe Face Detection in the browser. No images leave your device.
      </footer>
    </main>
  );
}
