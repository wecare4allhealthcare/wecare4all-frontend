/**
 * VideoCall.jsx — patient video consultation page. The ready-to-join
 * screen stays here; once the patient joins, ZegoVideoCall.jsx starts
 * the ZEGOCLOUD 1-on-1 consultation.
 */
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ZegoVideoCall from "../../components/ZegoVideoCall";
import TelemedicineNotice from "../../components/TelemedicineNotice";
import { ensureCallMediaPermissions } from "../../utils/callMedia";

const G = `
.vc{font-family:'Inter',sans-serif;background:var(--wc-navy-deepest);min-height:100vh;color:#fff;}
.vc *{box-sizing:border-box;}
@keyframes spin{to{transform:rotate(360deg)}}
.spin{width:36px;height:36px;border:3px solid rgba(255,255,255,.2);
  border-top:3px solid var(--wc-green-light);border-radius:50%;
  animation:spin .8s linear infinite;margin:0 auto;}
`;

export default function VideoCall() {
  const { t } = useTranslation();
  const { appointmentId } = useParams();
  const navigate           = useNavigate();
  const storageKey = `wc4a_joined_call_${appointmentId}`;
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [teleConsent, setTeleConsent] = useState(false);

  useEffect(() => {
    document.title = "Video Consultation — We Care 4 'all'";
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

  const end = () => {
    sessionStorage.removeItem(storageKey);
    navigate("/patient/dashboard");
  };

  if (joined) {
    return <ZegoVideoCall appointmentId={appointmentId} onEnd={end} />;
  }

  return (
    <div className="vc" style={{display:"flex",alignItems:"center",justifyContent:"center"}}>
      <style>{G}</style>
      <div style={{maxWidth:"480px",width:"100%",padding:"24px"}}>
        <div style={{background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.12)",
          borderRadius:"20px",padding:"36px",textAlign:"center",backdropFilter:"blur(12px)"}}>

          <div style={{width:"72px",height:"72px",background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
            borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",
            margin:"0 auto 20px",fontSize:"28px"}}>🎥</div>

          <h2 style={{fontFamily:"'Inter',sans-serif",fontSize:"22px",fontWeight:"700",
            marginBottom:"8px"}}>{t("videoCallPage.readyTitle")}</h2>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
            color:"rgba(255,255,255,.6)",marginBottom:"24px",lineHeight:"1.7"}}>
            {t("videoCallPage.readyDesc")}<br/>
            <strong>{t("videoCallPage.readyDescStrong")}</strong> {t("videoCallPage.readyDescSuffix")}
          </p>

          <div style={{background:"rgba(91,158,50,.15)",border:"1px solid rgba(16,185,129,.25)",
            borderRadius:"12px",padding:"16px",marginBottom:"24px",textAlign:"left"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",
              color:"var(--wc-green-pale)",marginBottom:"10px"}}>{t("videoCallPage.beforeJoining")}</p>
            {t("videoCallPage.checklist",{returnObjects:true}).map((item,i) => (
              <div key={i} style={{display:"flex",gap:"8px",alignItems:"flex-start",marginBottom:"7px"}}>
                <span style={{color:"var(--wc-green-light)",fontSize:"13px",flexShrink:0}}>✓</span>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                  color:"rgba(255,255,255,.7)"}}>{item}</span>
              </div>
            ))}
          </div>

          <TelemedicineNotice consented={teleConsent} onConsentChange={setTeleConsent} />

          <button onClick={join} disabled={!teleConsent || joining} style={{
            width:"100%",padding:"14px",borderRadius:"10px",border:"none",
            background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
            fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"15px",
            boxShadow:"0 4px 18px rgba(91,158,50,.45)",transition:"all .25s",
            opacity: teleConsent && !joining ? 1 : 0.55, cursor: teleConsent && !joining ? "pointer" : "not-allowed",
          }}
            onMouseEnter={e=>e.currentTarget.style.transform="translateY(-2px)"}
            onMouseLeave={e=>e.currentTarget.style.transform=""}>
            {joining ? "Allow camera and microphone…" : t("videoCallPage.joinBtn")}
          </button>

          <Link to="/patient/dashboard" style={{display:"block",marginTop:"14px",
            fontFamily:"'Inter',sans-serif",fontSize:"13px",
            color:"rgba(255,255,255,.45)"}}>{t("videoCallPage.backToDashboard")}</Link>
        </div>
      </div>
    </div>
  );
}
