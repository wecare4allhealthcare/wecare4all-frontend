/**
 * ZegoVideoCall.jsx — 1-on-1 telehealth consultation via ZEGOCLOUD
 * UIKit Prebuilt. Used by both the doctor and patient video pages.
 *
 * The backend mints a Token04 (POST /video/token); the ServerSecret
 * never reaches the browser. In-call mute/camera/screen-share/text
 * chat come from ZEGOCLOUD. PDF and image medical reports still go
 * through the existing /video-chat upload and files APIs.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ZegoUIKitPrebuilt } from "@zegocloud/zego-uikit-prebuilt";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const ALLOWED_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function readSessionUser() {
  const token = localStorage.getItem("wc4a_token");
  if (!token) return { token: null, role: null, userId: null };
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return { token, role: payload.role || null, userId: payload.sub ? String(payload.sub) : null };
  } catch {
    return { token, role: null, userId: null };
  }
}

function formatZegoError(err) {
  if (!err) return "Could not join the video consultation.";
  if (typeof err === "string") return err;
  return err.message || err.msg || err.errorMessage || JSON.stringify(err);
}

export default function ZegoVideoCall({ appointmentId, onEnd }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const zpRef = useRef(null);
  const leavingRef = useRef(false);
  const joinedRef = useRef(false);
  const unmountingRef = useRef(false);
  const initGenRef = useRef(0);
  const fileInputRef = useRef(null);
  const pollRef = useRef(null);

  const [status, setStatus] = useState("connecting");
  const [errorMsg, setErrorMsg] = useState("");
  const [reportsOpen, setReportsOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [fileError, setFileError] = useState("");

  const session = readSessionUser();
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  const showError = useCallback((message) => {
    setStatus("error");
    setErrorMsg(message);
  }, []);

  const finishCall = useCallback(async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    try {
      zpRef.current?.destroy?.();
    } catch {
      /* already torn down */
    }
    zpRef.current = null;
    if (onEndRef.current) {
      await onEndRef.current();
      return;
    }
    const { role } = readSessionUser();
    navigate(role === "doctor" ? "/doctor/dashboard" : "/patient/dashboard");
  }, [navigate]);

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
      /* reports panel is supplementary to the call itself */
    }
  }, [appointmentId]);

  useEffect(() => {
    const gen = ++initGenRef.current;
    unmountingRef.current = false;
    joinedRef.current = false;
    leavingRef.current = false;

    const start = async () => {
      const { token } = readSessionUser();
      if (!token) {
        showError("Not logged in.");
        return;
      }

      let creds;
      try {
        const res = await fetch(`${API}/video/token`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ appointment_id: appointmentId }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          const detail = Array.isArray(body.detail)
            ? body.detail.map((item) => item.msg || item).join(" ")
            : body.detail;
          throw new Error(detail || `Could not start the video consultation (${res.status}).`);
        }
        creds = body;
      } catch (err) {
        if (initGenRef.current === gen && !unmountingRef.current) {
          showError(formatZegoError(err) || "Could not start the video consultation.");
        }
        return;
      }

      if (initGenRef.current !== gen || unmountingRef.current || !containerRef.current) return;

      const appId = Number(creds.app_id);
      const roomId = String(creds.room_id || "");
      const userId = String(creds.user_id || "");
      const userName = String(creds.user_name || "User");
      const zegoToken = String(creds.token || "");

      if (!appId || !zegoToken.startsWith("04") || !roomId || !userId) {
        showError("Video consultation credentials were incomplete. Please try again.");
        return;
      }

      try {
        if (zpRef.current) {
          try { zpRef.current.destroy(); } catch { /* previous StrictMode instance */ }
          zpRef.current = null;
        }

        const kitToken = ZegoUIKitPrebuilt.generateKitTokenForProduction(
          appId,
          zegoToken,
          roomId,
          userId,
          userName,
        );
        const zp = ZegoUIKitPrebuilt.create(kitToken);
        zpRef.current = zp;
        zp.joinRoom({
          container: containerRef.current,
          scenario: { mode: ZegoUIKitPrebuilt.OneONoneCall },
          showPreJoinView: false,
          showLeavingView: false,
          showMyMicrophoneToggleButton: true,
          showMyCameraToggleButton: true,
          showScreenSharingButton: true,
          showTextChat: true,
          turnOnMicrophoneWhenJoining: true,
          turnOnCameraWhenJoining: true,
          autoLeaveRoomWhenOnlySelfInRoom: false,
          maxUsers: 2,
          onJoinRoom: () => {
            if (initGenRef.current !== gen || unmountingRef.current) return;
            joinedRef.current = true;
            setStatus("in-call");
            setErrorMsg("");
          },
          onLeaveRoom: () => {
            // Ignore StrictMode remounts, destroy() during init, and failed joins.
            // Only an actual in-room hang-up should complete/leave the consultation.
            if (unmountingRef.current || initGenRef.current !== gen) return;
            if (!joinedRef.current) {
              showError("The consultation room closed before the call connected. Check camera/microphone permission and try again.");
              return;
            }
            finishCall();
          },
          onReturnToHomeScreenClicked: () => {
            if (unmountingRef.current || initGenRef.current !== gen) return;
            if (!joinedRef.current) {
              showError("The consultation room closed before the call connected. Please try again.");
              return;
            }
            finishCall();
          },
        });
        // Reveal the ZEGOCLOUD room UI immediately so the local camera
        // preview is visible while login finishes. onJoinRoom then marks
        // the call as fully connected.
        if (initGenRef.current === gen && !unmountingRef.current) {
          setStatus("joining");
        }
      } catch (err) {
        if (initGenRef.current === gen && !unmountingRef.current) {
          showError(formatZegoError(err));
        }
      }
    };

    start();
    syncFiles();
    pollRef.current = setInterval(syncFiles, 4000);

    return () => {
      unmountingRef.current = true;
      clearInterval(pollRef.current);
      // Do not end the appointment here. StrictMode remounts this effect,
      // and destroy() can fire onLeaveRoom while the room is still joining.
      const zp = zpRef.current;
      zpRef.current = null;
      try {
        zp?.destroy?.();
      } catch {
        /* ignore */
      }
    };
  }, [appointmentId, finishCall, showError, syncFiles]);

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
    <div style={{ position: "fixed", inset: 0, background: "#06101f", fontFamily: "'Inter',sans-serif" }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      {(status === "connecting" || status === "error") && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 20, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: "14px", color: "#fff",
          textAlign: "center", padding: "24px", background: "rgba(6,16,31,.72)",
        }}>
          {status === "connecting" && <p style={{ fontSize: "15px" }}>Connecting to the consultation…</p>}
          {status === "error" && (
            <>
              <p style={{ fontSize: "15px", color: "#fca5a5", maxWidth: "420px" }}>{errorMsg}</p>
              <button
                onClick={() => window.location.reload()}
                style={{
                  marginTop: "8px", padding: "9px 20px", borderRadius: "9px",
                  border: "1px solid rgba(255,255,255,.3)", background: "rgba(255,255,255,.08)",
                  color: "#fff", cursor: "pointer", fontFamily: "'Inter',sans-serif", fontWeight: "600",
                }}
              >
                Try Again
              </button>
            </>
          )}
        </div>
      )}

      <button
        onClick={() => setReportsOpen((open) => !open)}
        style={{
          position: "absolute", top: "16px", right: reportsOpen ? "min(356px, calc(100% - 16px))" : "16px",
          zIndex: 40, padding: "8px 14px", borderRadius: "20px", border: "1px solid rgba(255,255,255,.2)",
          background: "rgba(18,59,74,.92)", color: "#fff", cursor: "pointer",
          fontFamily: "'Inter',sans-serif", fontWeight: "700", fontSize: "12.5px",
        }}
      >
        Medical reports{files.length ? ` (${files.length})` : ""}
      </button>

      {reportsOpen && (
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
              onClick={() => setReportsOpen(false)}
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
                  {file.sender_role === session.role ? "You" : file.sender_role}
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
    </div>
  );
}
