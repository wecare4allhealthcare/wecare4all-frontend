import { Link } from "react-router-dom";


export default function CreateVideoBtn({ appointmentId }) {
  // The appointment_id is the ZEGOCLOUD room key. Navigate to the
  // doctor video page; the Token04 is minted when they actually join.
  return (
    <Link to={`/doctor/video/${appointmentId}`}
      style={{padding:"7px 14px",borderRadius:"7px",background:"var(--wc-green)",color:"#fff",
        fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"600",textDecoration:"none"}}>
      🎥 Join Room
    </Link>
  );
}
