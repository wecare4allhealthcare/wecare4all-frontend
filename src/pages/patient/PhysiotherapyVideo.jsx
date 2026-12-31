import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ZegoVideoCall from "../../components/ZegoVideoCall";
import TelemedicineNotice from "../../components/TelemedicineNotice";
import { ensureCallMediaPermissions } from "../../utils/callMedia";
import { useAuth } from "../../context/AuthContext";

export default function PhysiotherapyVideo() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { isAdmin, role } = useAuth();
  const storageKey = `wc4a_joined_physio_${bookingId}`;
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [teleConsent, setTeleConsent] = useState(false);
  const back = isAdmin ? "/admin/dashboard?tab=physiotherapy_bookings"
    : role === "physiotherapist" ? "/physiotherapist/dashboard"
    : "/patient/physiotherapy";

  useEffect(() => {
    sessionStorage.removeItem(storageKey);
    return () => { sessionStorage.removeItem(storageKey); };
  }, [storageKey]);

  const join = async () => {
    if (!teleConsent || joining) return;
    setJoining(true);
    await ensureCallMediaPermissions();
    sessionStorage.setItem(storageKey, "1");
    setJoined(true);
  };

  if (joined) {
    return (
      <ZegoVideoCall
        physiotherapyBookingId={bookingId}
        onEnd={() => {
          sessionStorage.removeItem(storageKey);
          navigate(back);
        }}
      />
    );
  }

  return (
    <div style={{
      fontFamily: "'Inter',sans-serif", background: "var(--wc-navy-deepest, #0b1f3a)",
      minHeight: "100vh", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{ maxWidth: "480px", width: "100%", padding: "24px" }}>
        <div style={{
          background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)",
          borderRadius: "20px", padding: "36px", textAlign: "center",
        }}>
          <h2 style={{ fontSize: "22px", fontWeight: 700, marginBottom: "8px" }}>
            Ready to join your physiotherapy session?
          </h2>
          <TelemedicineNotice consented={teleConsent} onConsentChange={setTeleConsent} />
          <button
            type="button"
            onClick={join}
            disabled={!teleConsent || joining}
            style={{
              width: "100%", padding: "14px", borderRadius: "10px", border: "none",
              cursor: teleConsent && !joining ? "pointer" : "not-allowed",
              background: "linear-gradient(135deg,var(--wc-green,#5B9E32),var(--wc-green-dark,#3f7020))",
              color: "#fff", fontWeight: 700, fontSize: "15px",
              opacity: teleConsent && !joining ? 1 : 0.55,
            }}
          >
            {joining ? "Allow camera and microphone…" : "Join session"}
          </button>
        </div>
      </div>
    </div>
  );
}
