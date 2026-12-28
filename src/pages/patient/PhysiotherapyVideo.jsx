import { useNavigate, useParams } from "react-router-dom";
import ZegoVideoCall from "../../components/ZegoVideoCall";
import { useAuth } from "../../context/AuthContext";

export default function PhysiotherapyVideo() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { isAdmin, role } = useAuth();
  const back = isAdmin ? "/admin/dashboard?tab=physiotherapy_bookings"
    : role === "physiotherapist" ? "/physiotherapist/dashboard"
    : "/patient/physiotherapy";
  return <ZegoVideoCall physiotherapyBookingId={bookingId} onEnd={() => navigate(back)} />;
}
