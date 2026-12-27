/**
 * Medical reports shared during a consultation. Isolated from the
 * ZEGOCLOUD call so polling and uploads cannot remount the video room.
 */
import { useCallback, useEffect, useRef, useState } from "react";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const ALLOWED_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export default function MedicalReportsDrawer({ appointmentId }) {
  const fileInputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [fileError, setFileError] = useState("");

  const syncFiles = useCallback(async () => {
    const token = localStorage.getItem("wc4a_token");
    if (!token) return;
    try {
      const res = await fetch(`${API}/video-chat/${appointmentId}/files`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setFiles(data.files || []);
    } catch {
      /* reports are supplementary to the call */
    }
  }, [appointmentId]);

  useEffect(() => {
    syncFiles();
    const timer = setInterval(syncFiles, 4000);
    return () => clearInterval(timer);
  }, [syncFiles]);

  const uploadFile = async (file) => {
    if (!file) return;
    setFileError("");
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      setFileError("Only PDF, JPEG, PNG, or WebP files are allowed");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("File must be under 10MB");
      return;
    }
    setUploadingFile(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API}/video-chat/${appointmentId}/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Upload failed");
      await syncFiles();
    } catch (ex) {
      setFileError(ex.message || "Upload failed");
    } finally {
      setUploadingFile(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen((value) => !value)}
        style={{
          position: "absolute", top: "16px", right: open ? "min(356px, calc(100% - 16px))" : "16px",
          zIndex: 40, padding: "8px 14px", borderRadius: "20px", border: "1px solid rgba(255,255,255,.2)",
          background: "rgba(18,59,74,.92)", color: "#fff", cursor: "pointer",
          fontFamily: "'Inter',sans-serif", fontWeight: "700", fontSize: "12.5px",
        }}
      >
        Medical reports{files.length ? ` (${files.length})` : ""}
      </button>

      {open && (
        <div style={{
          position: "absolute", top: 0, right: 0, bottom: 0, width: "min(340px,100%)",
          background: "rgba(17,24,39,.97)", display: "flex", flexDirection: "column",
          borderLeft: "1px solid rgba(255,255,255,.1)", zIndex: 35,
        }}>
          <div style={{
            padding: "14px 16px", borderBottom: "1px solid rgba(255,255,255,.1)",
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <span style={{ color: "#fff", fontWeight: "700", fontSize: "14px" }}>Medical reports</span>
            <button
              onClick={() => setOpen(false)}
              style={{ background: "none", border: "none", color: "rgba(255,255,255,.6)", cursor: "pointer", fontSize: "18px" }}
            >
              ×
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px", display: "flex", flexDirection: "column", gap: "10px" }}>
            {files.length === 0 && (
              <p style={{ fontSize: "12.5px", color: "rgba(255,255,255,.45)", textAlign: "center", marginTop: "20px" }}>
                No reports shared yet. Upload a PDF or image for the other person to view.
              </p>
            )}
            {files.map((file) => (
              <a
                key={file.id}
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "block", background: "rgba(255,255,255,.08)", color: "#fff",
                  borderRadius: "12px", padding: "10px", textDecoration: "none",
                }}
              >
                {file.content_type?.startsWith("image/") ? (
                  <img
                    loading="lazy"
                    src={file.url}
                    alt={file.file_name}
                    style={{ maxWidth: "100%", borderRadius: "8px", display: "block", marginBottom: "8px" }}
                  />
                ) : (
                  <span style={{ fontSize: "20px" }}>📄 </span>
                )}
                <span style={{ fontSize: "12.5px", textDecoration: "underline" }}>{file.file_name}</span>
                <div style={{ fontSize: "11px", color: "rgba(255,255,255,.5)", marginTop: "4px" }}>
                  {file.sender_role}
                </div>
              </a>
            ))}
          </div>

          {fileError && (
            <p style={{ padding: "0 16px", fontSize: "11.5px", color: "#fca5a5" }}>{fileError}</p>
          )}

          <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,.1)" }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              style={{ display: "none" }}
              disabled={uploadingFile}
              onChange={(e) => {
                uploadFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingFile}
              style={{
                width: "100%", padding: "10px 12px", borderRadius: "9px", border: "none",
                background: "var(--wc-green)", color: "#fff", cursor: uploadingFile ? "wait" : "pointer",
                fontFamily: "'Inter',sans-serif", fontWeight: "700", fontSize: "13px",
              }}
            >
              {uploadingFile ? "Uploading…" : "Upload PDF or image"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
