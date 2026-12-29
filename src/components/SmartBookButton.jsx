import { RoleModal } from "./RoleModal";
import { useRoleBooking } from "./useRoleBooking";

/* Booking CTA that routes by role (see useRoleBooking). Shared by
   Home.jsx and HealthcareConsultancy.jsx; each page passes its own
   className so the button keeps that page's styling. */
export default function SmartBookButton({ className, label, style }) {
  const { showModal, handleBookingClick, closeModal, role, navigate } = useRoleBooking();
  return (
    <>
      <button onClick={() => handleBookingClick()} className={className} style={{cursor:"pointer",border:"none",...style}}>{label}</button>
      {showModal && (
        <RoleModal
          show={true}
          role={role}
          onLogin={() => { closeModal(); navigate("/login"); }}
          onCancel={closeModal}
        />
      )}
    </>
  );
}
