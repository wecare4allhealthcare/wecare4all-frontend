import { Link } from "react-router-dom";


export default function CreateVideoBtn({ appointmentId, appt }) {
  // The appointment_id is the ZEGOCLOUD room key. Navigate to the
  // doctor video page; the Token04 is minted when they actually join.
  // Unpaid visits stay blocked here so the doctor never opens a room
  // the backend will refuse.
  if (appt && appt.payment_status !== "paid") {
    return (
      <span style={{padding:"7px 14px",borderRadius:"7px",background:"#f1f5f9",
        color:"#64748b",fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"600",
        whiteSpace:"nowrap"}}>
        Awaiting payment
      </span>
    );
  }
  return (
    <Link to={`/doctor/video/${appointmentId}`}
      style={{padding:"7px 14px",borderRadius:"7px",background:"var(--wc-green)",color:"#fff",
        fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"600",textDecoration:"none"}}>
      🎥 Join Room
    </Link>
  );
}
