/**
 * utils/pdfExport.js — download a prescription or full appointment
 * history as a PDF. Pure client-side (jsPDF + jspdf-autotable), no
 * backend call and no paid service — generated entirely in the
 * patient's browser from data already on the page.
 *
 * jspdf-autotable v5 changed its API from a doc.autoTable(...) method
 * to a standalone autoTable(doc, ...) function — confirmed directly by
 * installing the actual package and testing it, not assumed from
 * memory, since the older plugin-style API silently doesn't exist
 * anymore in this version.
 */
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const TYPE_LABELS = { video: "Video Consultation", inperson: "In-Person Visit", home: "Home Visit" };

function addLetterhead(doc, title) {
  doc.setFontSize(16);
  doc.setTextColor(18, 59, 74);
  doc.text("We Care 4 'all'", 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(92, 107, 112);
  doc.text("Healthcare Consultancy · wecare4all.in", 14, 24);
  doc.setDrawColor(220, 233, 232);
  doc.line(14, 28, 196, 28);

  doc.setFontSize(14);
  doc.setTextColor(18, 59, 74);
  doc.text(title, 14, 38);
}

function fmtDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", { day:"numeric", month:"long", year:"numeric" });
}

/** Fetches an image URL and converts it to a base64 data URL — needed
 * because jsPDF's addImage() can't load a remote URL directly, and a
 * plain <img> load would hit a fresh CORS check jsPDF doesn't handle
 * for you. Supabase Storage's public bucket URLs already send
 * permissive CORS headers, so a straightforward fetch+blob→dataURL
 * round-trip works without needing a proxy. */
async function urlToDataUrl(url) {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/** Reads a data URL's own pixel dimensions so the image can be scaled
 * into the PDF at its correct aspect ratio instead of being stretched
 * to some arbitrary fixed box. */
function dataUrlDimensions(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 800, height: 1000 }); // reasonable fallback
    img.src = dataUrl;
  });
}

export async function downloadPrescriptionPDF(appt, items = [], imageUrl = null, options = {}) {
  const doc = new jsPDF();
  addLetterhead(doc, "Prescription & Consultation Notes");

  autoTable(doc, {
    startY: 46,
    theme: "plain",
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: { 0: { fontStyle: "bold", textColor: [92,107,112], cellWidth: 35 } },
    body: [
      ["Patient",   appt.patient_name || "—"],
      ["Doctor",    appt.doctors?.full_name || "—"],
      ["Reg. No.",  appt.doctors?.registration_number || appt.registration_number || "—"],
      ["Specialty", appt.doctors?.specialization || "—"],
      ["Date",      fmtDate(appt.appointment_date)],
      ["Time",      appt.appointment_time ? `${appt.appointment_time.slice(0,5)} IST` : "—"],
      ["Type",      TYPE_LABELS[appt.appointment_type] || appt.appointment_type || "—"],
    ],
  });

  let cursorY = doc.lastAutoTable.finalY + 10;

  if (items.length > 0) {
    doc.setFontSize(11);
    doc.setTextColor(22, 131, 138);
    doc.text("Medicines", 14, cursorY);
    doc.setDrawColor(168, 217, 217);
    doc.line(14, cursorY + 2, 196, cursorY + 2);

    autoTable(doc, {
      startY: cursorY + 6,
      theme: "striped",
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [22, 131, 138], textColor: [255,255,255] },
      head: [["Medicine", "Dosage", "Frequency", "Duration", "Instructions"]],
      body: items.map(it => [
        it.medicine_name || "—", it.dosage || "—", it.frequency || "—",
        it.duration || "—", it.instructions || "—",
      ]),
    });
    cursorY = doc.lastAutoTable.finalY + 10;
  }

  doc.setFontSize(11);
  doc.setTextColor(74, 127, 40);
  doc.text("Doctor's Notes / Prescription", 14, cursorY);
  doc.setDrawColor(168, 217, 137);
  doc.line(14, cursorY + 2, 196, cursorY + 2);

  doc.setFontSize(10);
  doc.setTextColor(38, 50, 56);
  const text = appt.prescription?.trim() || "No additional notes were added for this consultation.";
  const lines = doc.splitTextToSize(text, 180);
  doc.text(lines, 14, cursorY + 10);

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "This document is generated for your personal records. For medical decisions, always consult your doctor directly.",
    14, pageHeight - 12
  );

  // Uploaded prescription image (a doctor can attach a scanned/photo
  // prescription in addition to, or instead of, typed medicine rows —
  // see prescription_image_path in routes/appointments.py). Previously
  // this download only ever included the typed table; the image the
  // patient can already see in the dashboard's PrescriptionModal never
  // made it into the PDF at all, because the download button wasn't
  // even passed the image URL it had already fetched.
  if (imageUrl) {
    try {
      const dataUrl = await urlToDataUrl(imageUrl);
      const { width: imgW, height: imgH } = await dataUrlDimensions(dataUrl);
      const format = dataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";

      doc.addPage();
      doc.setFontSize(14);
      doc.setTextColor(18, 59, 74);
      doc.text("Prescription Image", 14, 20);
      doc.setDrawColor(220, 233, 232);
      doc.line(14, 24, 196, 24);

      // Fit within the printable area while preserving aspect ratio.
      const maxW = 182, maxH = 250;
      const scale = Math.min(maxW / imgW, maxH / imgH, 1);
      const drawW = imgW * scale, drawH = imgH * scale;
      doc.addImage(dataUrl, format, 14, 32, drawW, drawH);
    } catch {
      // Image fetch/convert failed (network hiccup, unsupported
      // format, etc.) — the PDF still has everything else, so fail
      // silently here rather than blocking the whole download over
      // one optional extra page.
    }
  }

  const fileName = `prescription-${String(appt.id || "consult").slice(0,8)}.pdf`;
  if (options.preview) {
    const blob = doc.output("blob");
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return;
  }
  doc.save(fileName);
}

export async function downloadAppointmentSummaryPDF(appt, items = [], imageUrl = null) {
  /**
   * Patient-facing single-page appointment summary PDF.
   *
   * Distinct from downloadPrescriptionPDF (which is the doctor's
   * clinical output, accessed via the Prescription & Notes modal).
   * This one is designed to be a clean keepsake the patient downloads
   * directly from their appointment card, immediately after completion,
   * without opening any modal first. It includes everything a patient
   * needs for their personal records:
   *
   *   - Consultation details (doctor, date, type)
   *   - What they reported as symptoms
   *   - Medicines prescribed (full structured list)
   *   - Doctor's notes / prescription text
   *   - A footer reminding them to follow up
   *
   * The medicine list is passed in as `items` — the caller is
   * responsible for fetching GET /appointments/{id}/prescription-items
   * before calling this function (see AppointmentCard in patient
   * Dashboard.jsx, which fetches on button click before calling).
   */
  const doc = new jsPDF();

  // ── Letterhead ──────────────────────────────────────────────
  doc.setFillColor(91, 158, 50);
  doc.rect(0, 0, 210, 36, "F");

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text("We Care 4 'all'", 14, 15);

  doc.setFontSize(10);
  doc.setTextColor(213, 233, 178);
  doc.text("Healthcare Consultancy · wecare4all.in", 14, 22);

  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text("Appointment Summary", 14, 31);

  // ── Consultation details box ─────────────────────────────────
  doc.setFillColor(250, 251, 248);
  doc.roundedRect(14, 42, 182, 52, 3, 3, "F");

  doc.setFontSize(9);
  doc.setTextColor(92, 107, 112);
  const detailRows = [
    ["Patient",     appt.patient_name || "—"],
    ["Doctor",      appt.doctors?.full_name || "—"],
    ["Specialization", appt.doctors?.specialization || "—"],
    ["Date",        fmtDate(appt.appointment_date)],
    ["Time",        appt.appointment_time ? `${appt.appointment_time.slice(0, 5)} IST` : "—"],
    ["Consultation", TYPE_LABELS[appt.appointment_type] || appt.appointment_type || "—"],
    ["Status",      "Completed ✓"],
  ];
  detailRows.forEach(([label, value], i) => {
    const y = 50 + i * 6;
    doc.setTextColor(92, 107, 112);
    doc.text(label, 18, y);
    doc.setTextColor(18, 59, 74);
    doc.setFontSize(9.5);
    doc.text(value, 72, y);
    doc.setFontSize(9);
  });

  let y = 102;

  // ── Symptoms ────────────────────────────────────────────────
  if (appt.symptoms) {
    doc.setFillColor(255, 251, 235);
    doc.roundedRect(14, y, 182, 1, 0, 0, "F");

    doc.setFontSize(10);
    doc.setTextColor(180, 83, 9);
    doc.text("Symptoms Reported", 14, y + 8);
    doc.setDrawColor(253, 230, 138);
    doc.line(14, y + 10, 196, y + 10);

    doc.setFontSize(9.5);
    doc.setTextColor(38, 50, 56);
    const sympLines = doc.splitTextToSize(appt.symptoms, 180);
    doc.text(sympLines, 14, y + 16);
    y += 16 + sympLines.length * 5 + 8;
  }

  // ── Medicines prescribed ─────────────────────────────────────
  if (items.length > 0) {
    doc.setFontSize(10);
    doc.setTextColor(22, 131, 138);
    doc.text("Medicines Prescribed", 14, y + 6);
    doc.setDrawColor(168, 217, 217);
    doc.line(14, y + 8, 196, y + 8);

    autoTable(doc, {
      startY: y + 12,
      theme: "striped",
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [22, 131, 138], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [232, 244, 244] },
      columnStyles: {
        0: { cellWidth: 48 },
        1: { cellWidth: 28 },
        2: { cellWidth: 32 },
        3: { cellWidth: 28 },
        4: { cellWidth: "auto" },
      },
      head: [["Medicine", "Dosage", "Frequency", "Duration", "Instructions"]],
      body: items.map(it => [
        it.medicine_name || "—",
        it.dosage        || "—",
        it.frequency     || "—",
        it.duration      || "—",
        it.instructions  || "—",
      ]),
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // ── Doctor's notes ───────────────────────────────────────────
  const notes = appt.prescription?.trim();
  if (notes) {
    doc.setFontSize(10);
    doc.setTextColor(74, 127, 40);
    doc.text("Doctor's Notes", 14, y + 6);
    doc.setDrawColor(168, 217, 137);
    doc.line(14, y + 8, 196, y + 8);

    doc.setFontSize(9.5);
    doc.setTextColor(38, 50, 56);
    const noteLines = doc.splitTextToSize(notes, 180);
    doc.text(noteLines, 14, y + 14);
    y += 14 + noteLines.length * 5 + 6;
  }

  if (!notes && items.length === 0) {
    doc.setFontSize(9.5);
    doc.setTextColor(148, 163, 184);
    doc.setFont(undefined, "italic");
    doc.text("No prescription or notes were added for this consultation.", 14, y + 10);
    doc.setFont(undefined, "normal");
  }

  // ── Footer ───────────────────────────────────────────────────
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFillColor(250, 251, 248);
  doc.rect(0, pageH - 20, 210, 20, "F");

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "This is an automated summary for your personal records. For clinical decisions, always consult your doctor directly. · wecare4all.in",
    14, pageH - 10
  );
  doc.text(
    `Generated: ${fmtDate(new Date())}`,
    196, pageH - 10, { align: "right" }
  );

  // Uploaded prescription image — same reasoning as
  // downloadPrescriptionPDF above: the patient could already see this
  // in the dashboard, but it never made it into either downloadable
  // PDF because neither call site was passed the URL it had fetched.
  if (imageUrl) {
    try {
      const dataUrl = await urlToDataUrl(imageUrl);
      const { width: imgW, height: imgH } = await dataUrlDimensions(dataUrl);
      const format = dataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";

      doc.addPage();
      doc.setFontSize(14);
      doc.setTextColor(18, 59, 74);
      doc.text("Prescription Image", 14, 20);
      doc.setDrawColor(220, 233, 232);
      doc.line(14, 24, 196, 24);

      const maxW = 182, maxH = 250;
      const scale = Math.min(maxW / imgW, maxH / imgH, 1);
      const drawW = imgW * scale, drawH = imgH * scale;
      doc.addImage(dataUrl, format, 14, 32, drawW, drawH);
    } catch {
      // fail silently — the rest of the summary is still complete and useful on its own
    }
  }

  doc.save(`appointment-summary-${appt.id.slice(0, 8)}.pdf`);
}

export function downloadAppointmentHistoryPDF(appointments, patientName) {
  const doc = new jsPDF();
  addLetterhead(doc, "Appointment History");

  doc.setFontSize(10);
  doc.setTextColor(92, 107, 112);
  doc.text(`Patient: ${patientName || "—"}`, 14, 44);
  doc.text(`Generated: ${fmtDate(new Date())}`, 14, 49);

  const rows = appointments.map(a => [
    fmtDate(a.appointment_date),
    a.appointment_time ? `${a.appointment_time.slice(0,5)} IST` : "—",
    a.doctors?.full_name || "—",
    a.doctors?.specialization || "—",
    TYPE_LABELS[a.appointment_type] || a.appointment_type || "—",
    a.status ? a.status.charAt(0).toUpperCase() + a.status.slice(1) : "—",
  ]);

  autoTable(doc, {
    startY: 56,
    head: [["Date", "Time", "Doctor", "Specialty", "Type", "Status"]],
    body: rows,
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [91, 158, 50], textColor: [255,255,255] },
    alternateRowStyles: { fillColor: [250, 251, 248] },
  });

  doc.save(`appointment-history-${new Date().toISOString().slice(0,10)}.pdf`);
}

/**
 * downloadHealthSummaryPDF — one consolidated PDF combining the
 * patient's Health Profile (allergies, chronic conditions, current
 * medications, past surgeries) and every prescribed medicine across
 * their full appointment history, on one document.
 *
 * WHY THIS EXISTS (Aug 2026 — client request): "Download History
 * (PDF)" already existed but only ever listed appointment metadata
 * (date/doctor/status) — genuinely useful for a records-keeping view,
 * but not something a new doctor or an emergency-room clinician could
 * actually act on, since it has no medical content at all. This is
 * specifically the "hand this single document to any doctor, anywhere,
 * and they have your real medical picture" artifact — the exact use
 * case this platform's own marketing describes for NRI patients
 * managing care across countries/doctors.
 *
 * healthProfile: the object from GET /health-profile (allergies,
 * chronic_conditions, current_medications, past_surgeries, height_cm,
 * weight_kg, blood_group, notes — any of which may be null/empty).
 * prescriptionsByAppointment: [{ appointment, items }] — items is
 * whatever GET /appointments/{id}/prescription-items returned for
 * that appointment; only completed appointments that actually have
 * prescribed items should be passed in (the caller filters — see
 * Dashboard.jsx's handleDownloadHealthSummary).
 */
export function downloadHealthSummaryPDF(healthProfile, prescriptionsByAppointment, patientName) {
  const doc = new jsPDF();
  addLetterhead(doc, "Health Summary");

  doc.setFontSize(10);
  doc.setTextColor(92, 107, 112);
  doc.text(`Patient: ${patientName || "—"}`, 14, 44);
  doc.text(`Generated: ${fmtDate(new Date())}`, 14, 49);

  let y = 58;

  // ── Health Profile block ──
  const hp = healthProfile || {};
  const profileRows = [
    ["Blood Group", hp.blood_group || "—"],
    ["Height / Weight", (hp.height_cm || hp.weight_kg) ? `${hp.height_cm ? hp.height_cm + " cm" : "—"} / ${hp.weight_kg ? hp.weight_kg + " kg" : "—"}` : "—"],
    ["Allergies", hp.allergies || "None recorded"],
    ["Chronic Conditions", hp.chronic_conditions || "None recorded"],
    ["Current Medications", hp.current_medications || "None recorded"],
    ["Past Surgeries", hp.past_surgeries || "None recorded"],
  ];
  if (hp.notes) profileRows.push(["Notes", hp.notes]);

  doc.setFontSize(12);
  doc.setTextColor(18, 59, 74);
  doc.text("Health Profile", 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    body: profileRows,
    styles: { fontSize: 9, cellPadding: 3.5 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 45, textColor: [18,59,74] }, 1: { textColor: [55,65,81] } },
    theme: "grid",
  });
  y = doc.lastAutoTable.finalY + 12;

  // ── Prescriptions block ──
  doc.setFontSize(12);
  doc.setTextColor(18, 59, 74);
  doc.text("Prescribed Medicines — Full History", 14, y);
  y += 4;

  const rows = [];
  for (const { appointment: a, items } of prescriptionsByAppointment) {
    for (const it of items) {
      rows.push([
        fmtDate(a.appointment_date),
        a.doctors?.full_name || "—",
        it.medicine_name || "—",
        [it.dosage, it.frequency, it.duration].filter(Boolean).join(" / ") || "—",
      ]);
    }
  }

  if (rows.length === 0) {
    doc.setFontSize(9.5);
    doc.setTextColor(107, 118, 136);
    doc.text("No prescribed medicines on record yet.", 14, y + 4);
  } else {
    autoTable(doc, {
      startY: y,
      head: [["Date", "Doctor", "Medicine", "Dosage / Frequency / Duration"]],
      body: rows,
      styles: { fontSize: 8.5, cellPadding: 3 },
      headStyles: { fillColor: [91, 158, 50], textColor: [255,255,255] },
      alternateRowStyles: { fillColor: [250, 251, 248] },
    });
  }

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  const pageH = doc.internal.pageSize.getHeight();
  doc.text("Generated by the patient from We Care 4 'all' — not a substitute for direct medical records.", 14, pageH - 10);

  doc.save(`health-summary-${new Date().toISOString().slice(0,10)}.pdf`);
}
