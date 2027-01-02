/**
 * VideoCall.jsx (doctor) — doctor video consultation page. The
 * ready-to-join screen stays here; once the doctor joins,
 * ZegoVideoCall.jsx starts the consultation (patient + up to 2 doctors).
 * Only the primary doctor clicking Hang Up marks the appointment completed.
 * Back, refresh, and leaving the page keep the consultation open.
 */
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import ZegoVideoCall from "../../components/ZegoVideoCall";
import TelemedicineNotice from "../../components/TelemedicineNotice";
import { fetchWithRetry } from "../../utils/fetchRetry";
import { ensureCallMediaPermissions } from "../../utils/callMedia";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.vc{font-family:'Inter',sans-serif;background:var(--wc-navy-deepest);min-height:100vh;color:#fff;}
.vc *{box-sizing:border-box;}
`;

function readDoctorId() {
  try {
    const token = localStorage.getItem("wc4a_token");
    return JSON.parse(atob(token.split(".")[1])).sub || "";
  } catch {
    return "";
  }
}

export default function DoctorVideoCall() {
  const { appointmentId } = useParams();
  const navigate           = useNavigate();
  const storageKey = `wc4a_joined_call_${appointmentId}`;
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [gateError, setGateError] = useState("");
  const [checking, setChecking] = useState(true);
  const [teleConsent, setTeleConsent] = useState(false);
  const [appt, setAppt] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [inviteId, setInviteId] = useState("");
  const [inviteMsg, setInviteMsg] = useState("");
  const [endError, setEndError] = useState("");
  const doctorId = readDoctorId();
  const isPrimary = appt && String(appt.doctor_id) === String(doctorId);

  useEffect(() => {
    document.title = "Video Consultation — We Care 4 'all'";
    sessionStorage.removeItem(storageKey);
    const token = localStorage.getItem("wc4a_token");
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchWithRetry(`${API}/appointments/${appointmentId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.detail || "You cannot open this consultation.");
        const row = json.appointment || {};
        if (row.appointment_type !== "video" || row.status !== "approved" || row.payment_status !== "paid") {
          throw new Error("Video consultation is only available for paid approved video appointments.");
        }
        if (cancelled) return;
        setAppt(row);
        setGateError("");
        if (String(row.doctor_id) === String(doctorId)) {
          const listRes = await fetch(`${API}/doctors?page_size=200`);
          const listJson = await listRes.json().catch(() => ({}));
          if (!cancelled) {
            setDoctors((listJson.doctors || []).filter((d) => String(d.id) !== String(doctorId)));
          }
        }
      } catch (ex) {
        sessionStorage.removeItem(storageKey);
        if (!cancelled) {
          setJoined(false);
          setGateError(ex.message || "You cannot open this consultation.");
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
      sessionStorage.removeItem(storageKey);
    };
  }, [appointmentId, storageKey, doctorId]);

  const join = async () => {
    if (!teleConsent || joining) return;
    setJoining(true);
    await ensureCallMediaPermissions();
    sessionStorage.setItem(storageKey, "1");
    setJoined(true);
  };

  const invite = async () => {
    if (!inviteId) return;
    setInviteMsg("");
    try {
      const token = localStorage.getItem("wc4a_token");
      const res = await fetch(`${API}/appointments/${appointmentId}/invite-doctor`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ doctor_id: inviteId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.detail || "Could not invite that doctor.");
      setAppt((prev) => ({ ...prev, second_doctor_id: inviteId }));
      setInviteMsg(`${json.second_doctor_name || "The specialist"} can now join this room.`);
    } catch (ex) {
      setInviteMsg(ex.message);
    }
  };

  const handleEnd = async () => {
    // Called only after ZegoVideoCall confirms an explicit Hang Up.
    sessionStorage.removeItem(storageKey);
    if (isPrimary) {
      try {
        const token = localStorage.getItem("wc4a_token");
        const res = await fetch(`${API}/video/session/${appointmentId}/end`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.detail || "Could not end the consultation. Please try again.");
      } catch (ex) {
        setEndError(ex.message || "Could not end the consultation. Please try again.");
        return;
      }
    }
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
    return (
      <>
        {endError && (
          <p style={{position:"fixed",top:12,left:"50%",transform:"translateX(-50%)",zIndex:20,
            background:"#7f1d1d",color:"#fff",padding:"10px 16px",borderRadius:8,
            fontFamily:"'Inter',sans-serif",fontSize:13,margin:0}}>
            {endError}
          </p>
        )}
        <ZegoVideoCall appointmentId={appointmentId} onEnd={handleEnd} />
      </>
    );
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
            {isPrimary
              ? "Your patient's video consultation is ready. You may invite one specialist doctor."
              : "You have been invited to join this video consultation as the second doctor."}
            <br/>
            Make sure your <strong>camera and microphone</strong> are allowed.
          </p>

          {isPrimary && (
            <div style={{textAlign:"left",marginBottom:"18px"}}>
              <label style={{display:"block",fontSize:"12px",color:"rgba(255,255,255,.7)",marginBottom:"6px"}}>
                Invite a second doctor
              </label>
              <div style={{display:"flex",gap:"8px"}}>
                <select value={inviteId} onChange={(e) => setInviteId(e.target.value)}
                  style={{flex:1,padding:"10px",borderRadius:"8px",border:"1px solid rgba(255,255,255,.2)",
                    background:"rgba(255,255,255,.08)",color:"#fff"}}>
                  <option value="">Select a specialist</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id} style={{color:"#111"}}>
                      {d.full_name} {d.specialization ? `— ${d.specialization}` : ""}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={invite}
                  style={{padding:"10px 12px",borderRadius:"8px",border:"none",cursor:"pointer",
                    background:"var(--wc-green)",color:"#fff",fontWeight:700,fontSize:"12px"}}>
                  Invite
                </button>
              </div>
              {inviteMsg && <p style={{fontSize:"12px",color:"#bbf7d0",margin:"8px 0 0"}}>{inviteMsg}</p>}
            </div>
          )}

          <TelemedicineNotice consented={teleConsent} onConsentChange={setTeleConsent} />

          <button onClick={join} disabled={!teleConsent || joining} style={{
            width:"100%",padding:"14px",borderRadius:"10px",border:"none",
            cursor: teleConsent && !joining ? "pointer" : "not-allowed",
            background:"linear-gradient(135deg,var(--wc-navy),#1e3a5f)",color:"#fff",
            fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"15px",
            boxShadow:"0 4px 18px rgba(18,59,74,.45)",transition:"all .25s",
            opacity: teleConsent && !joining ? 1 : 0.55,
          }}>
            {joining ? "Allow camera and microphone…" : "🎥 Join Video Consultation"}
          </button>

          <Link to="/doctor/dashboard" style={{display:"block",marginTop:"14px",
            fontFamily:"'Inter',sans-serif",fontSize:"13px",
            color:"rgba(255,255,255,.45)"}}>← Back to Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
