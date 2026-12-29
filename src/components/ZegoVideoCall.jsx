/**
 * ZegoVideoCall.jsx — 1-on-1 telehealth consultation via ZEGOCLOUD
 * UIKit Prebuilt. Used by both the doctor and patient video pages.
 *
 * The join effect depends only on appointmentId. Medical-report polling
 * and the doctor's in-call health/document view live in
 * MedicalReportsDrawer so they cannot remount this room.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ZegoUIKitPrebuilt } from "@zegocloud/zego-uikit-prebuilt";
import MedicalReportsDrawer from "./MedicalReportsDrawer";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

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

  useEffect(() => {
    let cancelled = false;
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
      const zp = zpRef.current;
      zpRef.current = null;
      try {
        zp?.destroy?.();
      } catch {
        /* already torn down */
      }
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
            setStatus("in-call");
            setErrorMsg("");
          },
          onLeaveRoom: () => {
            if (!hasEnteredRoomRef.current) {
              showError("Could not join the consultation room. Check your connection and camera permission, then try again.");
              return;
            }
            leaveAfterHangup();
          },
          onReturnToHomeScreenClicked: () => {
            if (!hasEnteredRoomRef.current) {
              showError("Could not join the consultation room. Please try again.");
              return;
            }
            leaveAfterHangup();
          },
        });
        if (!cancelled) setStatus("joining");
      } catch (err) {
        hasJoinedRef.current = false;
        showError(formatZegoError(err));
      }
    };

    // Defer past React StrictMode's mount/unmount so the room is created once.
    const timer = setTimeout(start, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      // Do not destroy the room or redirect here. Polling and parent
      // re-renders must not tear down a call that is still joining.
    };
  }, [appointmentId, physiotherapyBookingId]);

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

      {!physiotherapyBookingId && <MedicalReportsDrawer appointmentId={appointmentId} />}
    </div>
  );
}
