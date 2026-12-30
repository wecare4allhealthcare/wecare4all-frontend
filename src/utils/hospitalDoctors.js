export const EMPTY_HOSPITAL_DOCTOR = {
  name: "",
  qualification: "",
  registration_number: "",
  specialization: "",
  years_of_experience: "",
  opd_timings: "",
};

export function normalizeHospitalDoctor(item) {
  if (typeof item === "string") {
    const name = item.trim();
    return name ? { ...EMPTY_HOSPITAL_DOCTOR, name } : null;
  }
  if (!item || typeof item !== "object") return null;
  const name = String(item.name || item.doctor || "").trim();
  const specialization = String(item.specialization || item.specialty || item.department || "").trim();
  if (!name && !specialization) return null;
  return {
    name,
    qualification: String(item.qualification || "").trim(),
    registration_number: String(item.registration_number || item.reg_no || item.reg_number || "").trim(),
    specialization,
    years_of_experience: item.years_of_experience ?? item.experience_years ?? item.experience ?? "",
    opd_timings: String(item.opd_timings || item.opd || "").trim(),
  };
}

export function normalizeHospitalDoctors(value) {
  if (!value) return [];
  if (typeof value === "string") {
    return value.split(",").map(normalizeHospitalDoctor).filter(Boolean);
  }
  if (!Array.isArray(value)) return [];
  return value.map(normalizeHospitalDoctor).filter(Boolean);
}

export function isRosterTier(tier) {
  return tier === "growth" || tier === "strategic";
}
