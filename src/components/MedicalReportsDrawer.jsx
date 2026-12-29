/**
 * Medical reports shared during a consultation. Isolated from the
 * ZEGOCLOUD call so polling and uploads cannot remount the video room.
 *
 * Doctors also see the patient's health profile and previously uploaded
 * documents here, opened through short-lived signed URLs.
 */
import { useCallback, useEffect, useRef, useState } from "react";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const ALLOWED_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function readSessionRole() {
  const token = localStorage.getItem("wc4a_token");
  if (!token) return null;
  try {
    return JSON.parse(atob(token.split(".")[1])).role || null;
  } catch {
    return null;
  }
}

export default function MedicalReportsDrawer({ appointmentId }) {
  const fileInputRef = useRef(null);
  const isDoctor = readSessionRole() === "doctor";
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(isDoctor ? "health" : "call");
  const [files, setFiles] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [fileError, setFileError] = useState("");
  const [patientId, setPatientId] = useState(null);
  const [health, setHealth] = useState(null);
  const [docs, setDocs] = useState([]);
  const [clinicalError, setClinicalError] = useState("");
  const [clinicalLoading, setClinicalLoading] = useState(false);
  const [openingDocId, setOpeningDocId] = useState(null);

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

  const loadClinical = useCallback(async () => {
    if (!isDoctor) return;
    const token = localStorage.getItem("wc4a_token");
    if (!token) return;
    setClinicalLoading(true);
    setClinicalError("");
    try {
      const headers = { Authorization: `Bearer ${token}` };
      let pid = patientId;
      if (!pid) {
        const apptRes = await fetch(`${API}/appointments/${appointmentId}`, { headers });
        const apptJson = await apptRes.json().catch(() => ({}));
        if (!apptRes.ok) throw new Error(apptJson.detail || "Could not load this consultation.");
        pid = apptJson.appointment?.patient_id || null;
        setPatientId(pid);
      }
      if (!pid) throw new Error("No patient is linked to this consultation.");
      const [healthRes, docsRes] = await Promise.all([
        fetch(`${API}/health-profile/patient/${pid}`, { headers }),
        fetch(`${API}/patient-documents/patient/${pid}`, { headers }),
      ]);
      const healthJson = await healthRes.json().catch(() => ({}));
      const docsJson = await docsRes.json().catch(() => ({}));
      if (!healthRes.ok) throw new Error(healthJson.detail || "Could not load the health profile.");
      if (!docsRes.ok) throw new Error(docsJson.detail || "Could not load patient documents.");
      setHealth(healthJson);
      setDocs(docsJson.documents || []);
    } catch (ex) {
      setClinicalError(ex.message || "Could not load patient records.");
    } finally {
      setClinicalLoading(false);
    }
  }, [appointmentId, isDoctor, patientId]);

  useEffect(() => {
    if (open && isDoctor) loadClinical();
  }, [open, isDoctor, loadClinical]);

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

  const openDocument = async (doc) => {
    setOpeningDocId(doc.id);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res = await fetch(`${API}/patient-documents/${doc.id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.detail || "Could not open this document.");
      window.open(json.url, "_blank", "noopener,noreferrer");
    } catch (ex) {
      setClinicalError(ex.message || "Could not open this document.");
    } finally {
      setOpeningDocId(null);
    }
  };

  const drawerWidth = "min(360px,100%)";
  const field = (label, value) => value ? (
    <div style={{ marginBottom: "10px" }}>
      <div style={{ fontSize: "11px", fontWeight: "700", color: "rgba(255,255,255,.55)", marginBottom: "3px" }}>{label}</div>
      <div style={{ fontSize: "13px", color: "#fff", lineHeight: 1.5 }}>{value}</div>
    </div>
  ) : null;

  return (
    <>
      <button
        onClick={() => setOpen((value) => !value)}
        style={{
          position: "absolute", top: "16px", right: open ? `min(376px, calc(100% - 16px))` : "16px",
          zIndex: 40, padding: "8px 14px", borderRadius: "20px", border: "1px solid rgba(255,255,255,.2)",
          background: "rgba(18,59,74,.92)", color: "#fff", cursor: "pointer",
          fontFamily: "'Inter',sans-serif", fontWeight: "700", fontSize: "12.5px",
        }}
      >
        {isDoctor ? "Patient records" : "Medical reports"}{files.length ? ` (${files.length})` : ""}
      </button>

      {open && (
        <div style={{
          position: "absolute", top: 0, right: 0, bottom: 0, width: drawerWidth,
          background: "rgba(17,24,39,.97)", display: "flex", flexDirection: "column",
          borderLeft: "1px solid rgba(255,255,255,.1)", zIndex: 35,
        }}>
          <div style={{
            padding: "14px 16px", borderBottom: "1px solid rgba(255,255,255,.1)",
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <span style={{ color: "#fff", fontWeight: "700", fontSize: "14px" }}>
              {isDoctor ? "Patient records" : "Medical reports"}
            </span>
            <button
              onClick={() => setOpen(false)}
              style={{ background: "none", border: "none", color: "rgba(255,255,255,.6)", cursor: "pointer", fontSize: "18px" }}
            >
              ×
            </button>
          </div>

          {isDoctor && (
            <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
              {[["health", "Health"], ["docs", "Documents"], ["call", "Call files"]].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  style={{
                    flex: 1, padding: "10px 6px", border: "none", cursor: "pointer",
                    background: tab === id ? "rgba(255,255,255,.1)" : "transparent",
                    color: tab === id ? "#fff" : "rgba(255,255,255,.55)",
                    fontFamily: "'Inter',sans-serif", fontWeight: "700", fontSize: "12px",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px", display: "flex", flexDirection: "column", gap: "10px" }}>
            {isDoctor && tab === "health" && (
              <>
                {clinicalLoading && <p style={{ fontSize: "12.5px", color: "rgba(255,255,255,.45)" }}>Loading health profile…</p>}
                {clinicalError && <p style={{ fontSize: "12.5px", color: "#fca5a5" }}>{clinicalError}</p>}
                {!clinicalLoading && !clinicalError && (!health || health.exists === false) && (
                  <p style={{ fontSize: "12.5px", color: "rgba(255,255,255,.45)" }}>
                    This patient has not filled their health profile yet.
                  </p>
                )}
                {!clinicalLoading && !clinicalError && health && health.exists !== false && (
                  <div>
                    {(health.height_cm || health.weight_kg) && (
                      <p style={{ fontSize: "13px", color: "#fff", margin: "0 0 12px" }}>
                        {health.height_cm ? `${health.height_cm} cm` : ""}
                        {health.height_cm && health.weight_kg ? " · " : ""}
                        {health.weight_kg ? `${health.weight_kg} kg` : ""}
                      </p>
                    )}
                    {field("Allergies", health.allergies)}
                    {field("Chronic conditions", health.chronic_conditions)}
                    {field("Current medications", health.current_medications)}
                    {field("Past surgeries", health.past_surgeries)}
                    {field("Notes", health.notes)}
                    {!health.allergies && !health.chronic_conditions && !health.current_medications
                      && !health.past_surgeries && !health.notes && !health.height_cm && !health.weight_kg && (
                      <p style={{ fontSize: "12.5px", color: "rgba(255,255,255,.45)" }}>
                        Profile exists but all fields are empty.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}

            {isDoctor && tab === "docs" && (
              <>
                {clinicalLoading && <p style={{ fontSize: "12.5px", color: "rgba(255,255,255,.45)" }}>Loading documents…</p>}
                {clinicalError && <p style={{ fontSize: "12.5px", color: "#fca5a5" }}>{clinicalError}</p>}
                {!clinicalLoading && !clinicalError && docs.length === 0 && (
                  <p style={{ fontSize: "12.5px", color: "rgba(255,255,255,.45)" }}>
                    No documents uploaded by this patient yet.
                  </p>
                )}
                {docs.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => openDocument(doc)}
                    disabled={openingDocId === doc.id}
                    style={{
                      display: "block", width: "100%", textAlign: "left",
                      background: "rgba(255,255,255,.08)", color: "#fff",
                      borderRadius: "12px", padding: "10px", border: "none",
                      cursor: openingDocId === doc.id ? "wait" : "pointer",
                    }}
                  >
                    <span style={{ fontSize: "12.5px", textDecoration: "underline" }}>{doc.file_name}</span>
                    <div style={{ fontSize: "11px", color: "rgba(255,255,255,.5)", marginTop: "4px" }}>
                      {(doc.document_type || "document").replace("_", " ")}
                      {openingDocId === doc.id ? " · Opening…" : " · Open signed link"}
                    </div>
                  </button>
                ))}
              </>
            )}

            {(!isDoctor || tab === "call") && (
              <>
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
              </>
            )}
          </div>

          {(!isDoctor || tab === "call") && fileError && (
            <p style={{ padding: "0 16px", fontSize: "11.5px", color: "#fca5a5" }}>{fileError}</p>
          )}

          {(!isDoctor || tab === "call") && (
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
          )}
        </div>
      )}
    </>
  );
}
