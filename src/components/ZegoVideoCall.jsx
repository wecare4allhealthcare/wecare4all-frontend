/**
 * ZegoVideoCall.jsx — 1-on-1 telehealth consultation via ZEGOCLOUD
 * UIKit Prebuilt. Used by both the doctor and patient video pages.
 *
 * Leaving the page only destroys the local UIKit player so the camera
 * and microphone are released. The appointment room itself stays open
 * and can be rejoined from the dashboard.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ZegoUIKitPrebuilt } from "@zegocloud/zego-uikit-prebuilt";
import MedicalReportsDrawer from "./MedicalReportsDrawer";
import { ensureCallMediaPermissions } from "../utils/callMedia";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const JOIN_TIMEOUT_MS = 45000;

function readSessionUser() {
  const token = localStorage.getItem("wc4a_token");
  if (!token) return { token: null, role: null };
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return { token, role: payload.role || null };
  } catch {
    return { token, role: null };
  }
}

function formatZegoError(err) {
  if (!err) return "Could not join the video consultation.";
  if (typeof err === "string") return err;
  return err.message || err.msg || err.errorMessage || JSON.stringify(err);
}

function destroyLocalPlayer(zpRef) {
  const zp = zpRef.current;
  zpRef.current = null;
  try {
    zp?.destroy?.();
  } catch {
    /* already torn down */
  }
}

// Chrome blocks unload via Permissions-Policy. ZEGOCLOUD UIKit still
// registers window unload handlers; remap those to pagehide so Back /
// tab close only tear down the local player.
function installUnloadToPagehideShim() {
  const originalAdd = window.addEventListener.bind(window);
  const originalRemove = window.removeEventListener.bind(window);
  const remapped = new WeakSet();

  window.addEventListener = (type, listener, options) => {
    if (type === "unload" && typeof listener === "function") {
      remapped.add(listener);
      return originalAdd("pagehide", listener, options);
    }
    return originalAdd(type, listener, options);
  };
  window.removeEventListener = (type, listener, options) => {
    if (type === "unload" && typeof listener === "function" && remapped.has(listener)) {
      return originalRemove("pagehide", listener, options);
    }
    return originalRemove(type, listener, options);
  };

  const previousOnUnload = window.onunload;
  if (typeof previousOnUnload === "function") {
    window.onunload = null;
    originalAdd("pagehide", previousOnUnload);
  }

  return () => {
    window.addEventListener = originalAdd;
    window.removeEventListener = originalRemove;
    if (typeof previousOnUnload === "function") {
      originalRemove("pagehide", previousOnUnload);
      window.onunload = previousOnUnload;
    }
  };
}

export default function ZegoVideoCall({ appointmentId, physiotherapyBookingId, onEnd }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const zpRef = useRef(null);
  const hasJoinedRef = useRef(false);
  const hasEnteredRoomRef = useRef(false);
  const explicitLeaveRef = useRef(false);
  const onEndRef = useRef(onEnd);
  const navigateRef = useRef(navigate);
  onEndRef.current = onEnd;
  navigateRef.current = navigate;

  const [status, setStatus] = useState("connecting");
  const [errorMsg, setErrorMsg] = useState("");
  const [joinNonce, setJoinNonce] = useState(0);

  const retryJoin = () => {
    destroyLocalPlayer(zpRef);
    hasJoinedRef.current = false;
    hasEnteredRoomRef.current = false;
    explicitLeaveRef.current = false;
    setErrorMsg("");
    setStatus("connecting");
    setJoinNonce((n) => n + 1);
  };

  useEffect(() => {
    let cancelled = false;
    let joinTimer = null;
    hasJoinedRef.current = false;
    hasEnteredRoomRef.current = false;
    explicitLeaveRef.current = false;

    const showError = (message) => {
      if (cancelled) return;
      setStatus("error");
      setErrorMsg(message);
    };

    const leaveAfterHangup = async () => {
      if (!hasEnteredRoomRef.current || explicitLeaveRef.current) return;
      explicitLeaveRef.current = true;
      destroyLocalPlayer(zpRef);
      if (onEndRef.current) {
        await onEndRef.current();
        return;
      }
      const { role } = readSessionUser();
      navigateRef.current(role === "doctor" ? "/doctor/dashboard" : role === "physiotherapist" ? "/physiotherapist/dashboard" : "/patient/dashboard");
    };

    const start = async () => {
      if (hasJoinedRef.current) return;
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
          body: JSON.stringify(physiotherapyBookingId
            ? { physiotherapy_booking_id: physiotherapyBookingId, telemedicine_consent: true }
            : { appointment_id: appointmentId, telemedicine_consent: true }),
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
        showError(formatZegoError(err));
        return;
      }

      if (cancelled || hasJoinedRef.current || !containerRef.current) return;

      await ensureCallMediaPermissions();
      if (cancelled || hasJoinedRef.current || !containerRef.current) return;

      const appId = Number(creds.app_id);
      const roomId = String(creds.room_id || "");
      const userId = String(creds.user_id || "");
      const userName = String(creds.user_name || "User");
      const zegoToken = String(creds.token || "");

      if (!Number.isInteger(appId) || appId <= 0 || !zegoToken.startsWith("04") || !roomId || !userId) {
        showError("Video consultation credentials were incomplete. Please try again.");
        return;
      }
      if (!/^[A-Za-z0-9]+$/.test(roomId) || !/^[A-Za-z0-9]+$/.test(userId)) {
        showError("Video room identity must be letters and numbers only. Please try again.");
        return;
      }

      try {
        const kitToken = ZegoUIKitPrebuilt.generateKitTokenForProduction(
          Number(appId),
          zegoToken,
          roomId,
          userId,
          userName,
        );
        const zp = ZegoUIKitPrebuilt.create(kitToken);
        zpRef.current = zp;
        hasJoinedRef.current = true;
        zp.joinRoom({
          container: containerRef.current,
          scenario: { mode: physiotherapyBookingId ? ZegoUIKitPrebuilt.OneONoneCall : ZegoUIKitPrebuilt.GroupCall },
          showPreJoinView: false,
          showLeavingView: false,
          showMyMicrophoneToggleButton: true,
          showMyCameraToggleButton: true,
          showScreenSharingButton: true,
          showTextChat: true,
          turnOnMicrophoneWhenJoining: true,
          turnOnCameraWhenJoining: true,
          autoLeaveRoomWhenOnlySelfInRoom: false,
          maxUsers: physiotherapyBookingId ? 2 : 3,
          onJoinRoom: () => {
            if (cancelled) return;
            hasEnteredRoomRef.current = true;
            if (joinTimer) clearTimeout(joinTimer);
            setStatus("in-call");
            setErrorMsg("");
          },
          onLeaveRoom: () => {
            // Back, refresh, and unmount destroy the local player only.
            // Completing the appointment happens solely from Hang Up.
            if (cancelled) return;
            if (!hasEnteredRoomRef.current) {
              showError("Could not join the consultation room. Check your connection and camera permission, then try again.");
              return;
            }
            leaveAfterHangup();
          },
          onReturnToHomeScreenClicked: () => {
            if (cancelled) return;
            if (!hasEnteredRoomRef.current) {
              showError("Could not join the consultation room. Please try again.");
              return;
            }
            leaveAfterHangup();
          },
        });
        if (!cancelled) setStatus("joining");
        joinTimer = setTimeout(() => {
          if (cancelled || hasEnteredRoomRef.current) return;
          destroyLocalPlayer(zpRef);
          hasJoinedRef.current = false;
          showError("Could not connect to the consultation room. The appointment link is still open.");
        }, JOIN_TIMEOUT_MS);
      } catch (err) {
        hasJoinedRef.current = false;
        destroyLocalPlayer(zpRef);
        showError(formatZegoError(err));
      }
    };

    const releaseLocalPlayer = () => {
      cancelled = true;
      if (joinTimer) clearTimeout(joinTimer);
      destroyLocalPlayer(zpRef);
    };

    const restoreUnloadShim = installUnloadToPagehideShim();

    // Defer past React StrictMode's mount/unmount so the room is created once.
    const timer = setTimeout(start, 0);
    window.addEventListener("pagehide", releaseLocalPlayer);

    return () => {
      window.removeEventListener("pagehide", releaseLocalPlayer);
      clearTimeout(timer);
      releaseLocalPlayer();
      restoreUnloadShim();
    };
  }, [appointmentId, physiotherapyBookingId, joinNonce]);

  const showOverlay = status === "connecting" || status === "joining" || status === "error";

  return (
    <div style={{ position: "fixed", inset: 0, background: "#06101f", fontFamily: "'Inter',sans-serif" }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      {showOverlay && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 20, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: "14px", color: "#fff",
          textAlign: "center", padding: "24px", background: status === "joining" ? "transparent" : "rgba(6,16,31,.72)",
          pointerEvents: status === "joining" ? "none" : "auto",
        }}>
          {status === "connecting" && <p style={{ fontSize: "15px" }}>Connecting to the consultation… Allow camera and microphone if asked.</p>}
          {status === "error" && (
            <>
              <p style={{ fontSize: "15px", color: "#fca5a5", maxWidth: "420px" }}>{errorMsg}</p>
              <button
                onClick={retryJoin}
                style={{
                  marginTop: "8px", padding: "9px 20px", borderRadius: "9px",
                  border: "1px solid rgba(255,255,255,.3)", background: "rgba(255,255,255,.08)",
                  color: "#fff", cursor: "pointer", fontFamily: "'Inter',sans-serif", fontWeight: "600",
                }}
              >
                Retry Join
              </button>
            </>
          )}
        </div>
      )}

      {!physiotherapyBookingId && <MedicalReportsDrawer appointmentId={appointmentId} />}
    </div>
  );
}
