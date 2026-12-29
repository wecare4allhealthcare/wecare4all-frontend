import { API } from "./shared";
import { downloadPrescriptionPDF } from "../../../utils/pdfExport";

/** Load the same prescription payload the patient PDF uses, then
 * download or preview it for the issuing doctor. */
export async function exportDoctorPrescriptionPDF(appt, token, { preview = false } = {}) {
  const headers = { Authorization: `Bearer ${token}` };
  const [apptRes, itemsRes, imageRes] = await Promise.all([
    fetch(`${API}/appointments/${appt.id}`, { headers }),
    fetch(`${API}/appointments/${appt.id}/prescription-items`, { headers }),
    fetch(`${API}/appointments/${appt.id}/prescription-image`, { headers }),
  ]);
  const apptJson = await apptRes.json().catch(() => ({}));
  if (!apptRes.ok) throw new Error(apptJson.detail || "Could not load this prescription.");
  const itemsJson = await itemsRes.json().catch(() => ({}));
  if (!itemsRes.ok) throw new Error(itemsJson.detail || "Could not load prescription medicines.");
  const imageJson = await imageRes.json().catch(() => ({}));
  const fullAppt = { ...appt, ...(apptJson.appointment || {}) };
  if (appt.prescription != null) fullAppt.prescription = appt.prescription;
  await downloadPrescriptionPDF(
    fullAppt,
    itemsJson.items || [],
    imageRes.ok ? (imageJson.url || null) : null,
    { preview },
  );
}
