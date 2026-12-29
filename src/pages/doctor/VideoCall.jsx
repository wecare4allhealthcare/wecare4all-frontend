/**
 * VideoCall.jsx (doctor) — doctor video consultation page. The
 * ready-to-join screen stays here; once the doctor joins,
 * ZegoVideoCall.jsx starts the ZEGOCLOUD 1-on-1 consultation.
 * Leaving the call marks the appointment completed.
 */
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import ZegoVideoCall from "../../components/ZegoVideoCall";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.vc{font-family:'Inter',sans-serif;background:var(--wc-navy-deepest);min-height:100vh;color:#fff;}
.vc *{box-sizing:border-box;}
`;

export default function DoctorVideoCall() {
  const { appointmentId } = useParams();
  const navigate           = useNavigate();
  const storageKey = `wc4a_joined_call_${appointmentId}`;
  const [joined, setJoined] = useState(() => sessionStorage.getItem(storageKey) === "1");
  const [gateError, setGateError] = useState("");
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    document.title = "Video Consultation — We Care 4 'all'";
    const token = localStorage.getItem("wc4a_token");
    (async () => {
      try {
        const res = await fetch(`${API}/appointments/${appointmentId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.detail || "You cannot open this consultation.");
        const appt = json.appointment || {};
        if (appt.appointment_type !== "video" || appt.status !== "approved" || appt.payment_status !== "paid") {
          throw new Error("Video consultation is only available for paid approved video appointments.");
        }
        setGateError("");
      } catch (ex) {
        sessionStorage.removeItem(storageKey);
        setJoined(false);
        setGateError(ex.message || "You cannot open this consultation.");
      } finally {
        setChecking(false);
      }
    })();
  }, [appointmentId, storageKey]);

  const join = () => {
    sessionStorage.setItem(storageKey, "1");
    setJoined(true);
  };

  const handleEnd = async () => {
    sessionStorage.removeItem(storageKey);
    try {
      const token = localStorage.getItem("wc4a_token");
      await fetch(`${API}/video/session/${appointmentId}/end`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {}
    navigate("/doctor/dashboard");
  };

  if (checking) {
    return (
      <div className="vc" style={{display:"flex",alignItems:"center",justifyContent:"center"}}>
        <style>{G}</style>
        <p style={{fontFamily:"'Inter',sans-serif",color:"rgba(255,255,255,.7)"}}>Checking consultation…</p>
      </div>
    );
  }

  if (gateError) {
    return (
      <div className="vc" style={{display:"flex",alignItems:"center",justifyContent:"center"}}>
        <style>{G}</style>
        <div style={{maxWidth:"480px",width:"100%",padding:"24px",textAlign:"center"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"15px",color:"#fca5a5",marginBottom:"18px"}}>{gateError}</p>
          <Link to="/doctor/dashboard" style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
            color:"rgba(255,255,255,.7)"}}>← Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  if (joined) {
    return <ZegoVideoCall appointmentId={appointmentId} onEnd={handleEnd} />;
  }

  return (
    <div className="vc" style={{display:"flex",alignItems:"center",justifyContent:"center"}}>
      <style>{G}</style>
      <div style={{maxWidth:"480px",width:"100%",padding:"24px"}}>
        <div style={{background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.12)",
          borderRadius:"20px",padding:"36px",textAlign:"center",backdropFilter:"blur(12px)"}}>

          <div style={{width:"72px",height:"72px",background:"linear-gradient(135deg,var(--wc-navy),#1e3a5f)",
            borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",
            margin:"0 auto 20px",fontSize:"28px"}}>🎥</div>

          <h2 style={{fontFamily:"'Inter',sans-serif",fontSize:"22px",fontWeight:"700",
            marginBottom:"8px"}}>Ready to Join?</h2>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
            color:"rgba(255,255,255,.6)",marginBottom:"24px",lineHeight:"1.7"}}>
            Your patient's video consultation is ready.<br/>
            Make sure your <strong>camera and microphone</strong> are allowed.
          </p>

          <button onClick={join} style={{
            width:"100%",padding:"14px",borderRadius:"10px",border:"none",cursor:"pointer",
            background:"linear-gradient(135deg,var(--wc-navy),#1e3a5f)",color:"#fff",
            fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"15px",
            boxShadow:"0 4px 18px rgba(18,59,74,.45)",transition:"all .25s",
          }}
            onMouseEnter={e=>e.currentTarget.style.transform="translateY(-2px)"}
            onMouseLeave={e=>e.currentTarget.style.transform=""}>
            🎥 Join Video Consultation
          </button>

          <Link to="/doctor/dashboard" style={{display:"block",marginTop:"14px",
            fontFamily:"'Inter',sans-serif",fontSize:"13px",
            color:"rgba(255,255,255,.45)"}}>← Back to Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
