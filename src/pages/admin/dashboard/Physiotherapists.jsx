import { useEffect, useState } from "react";
import { adminFetch, API, DeleteButton, SectionHead, Spinner } from "./shared";
import { showToast } from "../../../components/Toast";
import PhysioBadge from "../../../components/PhysioBadge";
import PhysioTherapyAreas from "../../../components/PhysioTherapyAreas";
import { formatFeeRange, joinTherapyAreas, parseTherapyAreas, physioRequest, PUBLIC_SESSION_TYPES } from "../../../utils/physiotherapy";

const inp = { width: "100%", border: "1.5px solid var(--wc-border)", borderRadius: 9, padding: "9px 12px", fontFamily: "inherit", fontSize: 13.5 };
const lbl = { display: "block", fontSize: 11.5, fontWeight: 700, color: "#374151", marginBottom: 4, fontFamily: "'Inter',sans-serif" };
const empty = { full_name: "", email: "", phone: "", qualification: "", specialization: "", experience_years: "",
  consultation_fee: "", consultation_fee_to: "", home_visit_fee: "", home_visit_fee_to: "", mode: "all", city: "", area: "", bio: "", registration_number: "",
  is_verified: true, is_active: true, commission_rate: 20, login_email: "", password: "" };

function Field({ label, children }) {
  return <div><label style={lbl}>{label}</label>{children}</div>;
}

function PhysioForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState({
    ...(initial || empty),
    specialization: joinTherapyAreas(initial?.therapy_areas || initial?.specialization || ""),
    password: "",
  });
  const [created, setCreated] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const editing = !!initial?.id;

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setErr("");
    if (!editing && !(form.password || "").trim()) {
      setErr("Password is required so the physiotherapist can log in.");
      return;
    }
    if ((form.password || "").trim() && form.password.trim().length < 6) {
      setErr("Password must be at least 6 characters.");
      return;
    }
    if (!editing && !(form.login_email || form.email || "").trim()) {
      setErr("Email or linked login email is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, therapy_areas: parseTherapyAreas(form.specialization), specialization: joinTherapyAreas(form.specialization) };
      ["experience_years", "consultation_fee", "home_visit_fee", "commission_rate"].forEach((k) => {
        payload[k] = payload[k] === "" ? (k === "commission_rate" ? 20 : 0) : Number(payload[k]);
      });
      ["consultation_fee_to", "home_visit_fee_to"].forEach((k) => {
        payload[k] = payload[k] === "" || payload[k] == null ? null : Number(payload[k]);
      });
      if (!editing) delete payload.id;
      if (editing) {
        if (payload.password) payload.new_password = payload.password;
        delete payload.password;
        await physioRequest(`/admin/${initial.id}`, { method: "PUT", body: payload });
        showToast("Physiotherapist updated", "success");
        onSaved();
        onClose();
      } else {
        const json = await physioRequest("/admin", { method: "POST", body: payload });
        showToast("Physiotherapist added", "success");
        onSaved();
        setCreated(json.credentials || { email: form.login_email || form.email, password: form.password });
      }
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" role="dialog" aria-modal="true" style={{ maxWidth: 620 }}>
        <div style={{ background: "linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ color: "#fff", margin: 0, fontSize: 17 }}>{editing ? "Edit Physiotherapist" : "Add New Physiotherapist"}</h3>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: "rgba(255,255,255,.15)", border: "none", color: "#fff", width: 32, height: 32, borderRadius: 8, cursor: "pointer" }}>×</button>
        </div>
        {created ? (
          <div style={{ padding: 24, textAlign: "center", fontFamily: "'Inter',sans-serif" }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
            <h3 style={{ color: "var(--wc-navy)", margin: "0 0 12px" }}>Physiotherapist created</h3>
            <div style={{ background: "var(--wc-sage)", border: "1px solid #86efac", borderRadius: 10, padding: 14, textAlign: "left", marginBottom: 14 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: "#15803d", margin: "0 0 8px" }}>Share these login details</p>
              <p style={{ margin: "0 0 4px", fontSize: 13 }}><span style={{ color: "var(--wc-muted)" }}>Email: </span><strong>{created.email}</strong></p>
              <p style={{ margin: 0, fontSize: 13 }}><span style={{ color: "var(--wc-muted)" }}>Password: </span><strong>{created.password}</strong></p>
            </div>
            <button type="button" className="btn-sm btn-navy" onClick={onClose}>Close</button>
          </div>
        ) : (
        <form onSubmit={save} className="ad-modal-grid" style={{ padding: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11, fontFamily: "'Inter',sans-serif" }}>
          <div style={{ gridColumn: "span 2" }}><Field label="Full Name *"><input style={inp} value={form.full_name} onChange={(e) => set("full_name", e.target.value)} required /></Field></div>
          <Field label="Email"><input style={inp} type="email" value={form.email || ""} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Phone"><input style={inp} value={form.phone || ""} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="Qualification"><input style={inp} value={form.qualification || ""} placeholder="BPT, MPT" onChange={(e) => set("qualification", e.target.value)} /></Field>
          <div style={{ gridColumn: "span 2" }}>
            <Field label="Therapy Areas / Specializations">
              <PhysioTherapyAreas value={form.specialization} onChange={(v) => set("specialization", v)} disabled={saving} />
            </Field>
          </div>
          <Field label="Experience (years)"><input style={inp} type="number" min="0" value={form.experience_years} onChange={(e) => set("experience_years", e.target.value)} /></Field>
          <Field label="Clinic Fee From (₹)"><input style={inp} type="number" min="0" value={form.consultation_fee} onChange={(e) => set("consultation_fee", e.target.value)} /></Field>
          <Field label="Clinic Fee To (₹)"><input style={inp} type="number" min="0" value={form.consultation_fee_to ?? ""} placeholder="Optional max" onChange={(e) => set("consultation_fee_to", e.target.value)} /></Field>
          <Field label="Home Visit Fee From (₹)"><input style={inp} type="number" min="0" value={form.home_visit_fee} onChange={(e) => set("home_visit_fee", e.target.value)} /></Field>
          <Field label="Home Visit Fee To (₹)"><input style={inp} type="number" min="0" value={form.home_visit_fee_to ?? ""} placeholder="Optional max" onChange={(e) => set("home_visit_fee_to", e.target.value)} /></Field>
          <Field label="Mode">
            <select style={inp} value={form.mode} onChange={(e) => set("mode", e.target.value)}>
              <option value="all">Clinic & Home Visit</option>
              {PUBLIC_SESSION_TYPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              {form.mode === "online" && <option value="online">Online (legacy)</option>}
            </select>
          </Field>
          <Field label="City"><input style={inp} value={form.city || ""} onChange={(e) => set("city", e.target.value)} /></Field>
          <Field label="Area"><input style={inp} value={form.area || ""} onChange={(e) => set("area", e.target.value)} /></Field>
          <Field label="Registration Number"><input style={inp} value={form.registration_number || ""} placeholder="IAP / state council" onChange={(e) => set("registration_number", e.target.value)} /></Field>
          <Field label="Commission (%)"><input style={inp} type="number" min="0" max="100" value={form.commission_rate} onChange={(e) => set("commission_rate", e.target.value)} /></Field>
          <Field label="Linked Login Email"><input style={inp} type="email" value={form.login_email || ""} placeholder="Used to log in as Physiotherapist" onChange={(e) => set("login_email", e.target.value)} /></Field>
          <Field label={editing ? "Reset Password" : "Password *"}>
            <input style={inp} type="text" value={form.password || ""} placeholder={editing ? "Leave blank to keep current password" : "At least 6 characters"} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" />
          </Field>
          <div style={{ gridColumn: "span 2" }}><Field label="Bio"><textarea style={{ ...inp, minHeight: 70, resize: "vertical" }} value={form.bio || ""} onChange={(e) => set("bio", e.target.value)} /></Field></div>
          <div style={{ gridColumn: "span 2", display: "flex", gap: 16 }}>
            {[["is_verified", "Verified"], ["is_active", "Active"]].map(([k, label]) => (
              <label key={k} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                <input type="checkbox" checked={!!form[k]} onChange={(e) => set(k, e.target.checked)} /> {label}
              </label>
            ))}
          </div>
          {err && <p role="alert" style={{ gridColumn: "span 2", color: "#dc2626", fontSize: 13, margin: 0 }}>⚠ {err}</p>}
          <div style={{ gridColumn: "span 2", display: "flex", gap: 10 }}>
            <button type="submit" className="btn-sm btn-navy" disabled={saving} style={{ opacity: saving ? 0.6 : 1, cursor: saving ? "not-allowed" : "pointer" }}>
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Physiotherapist →"}
            </button>
            <button type="button" className="btn-sm btn-outline" onClick={onClose}>Cancel</button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}

export default function Physiotherapists({ token }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const json = await physioRequest("/admin");
      setRows(json.physiotherapists || []);
    } catch (err) {
      showToast(err.message, "error");
      setRows([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const upload = async (id, file) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await adminFetch(`${API}/physiotherapy/admin/${id}/photo`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Upload failed");
      showToast("Photo uploaded", "success");
      load();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <SectionHead title="Physiotherapists" count={rows.length}
        action={<button className="btn-sm btn-navy" onClick={() => setAdding(true)}>+ Add Physiotherapist</button>} />
      {loading ? <Spinner /> : rows.length === 0 ? <p style={{ color: "var(--wc-muted)", fontSize: 13 }}>No physiotherapists added yet.</p> : rows.map((p) => (
        <div key={p.id} className="data-row">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#e6f1f8", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", flexShrink: 0 }}>
                {p.profile_image ? <img src={p.profile_image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                  : <strong>{(p.full_name || "P")[0]}</strong>}
                <label style={{ position: "absolute", bottom: -2, right: -2, width: 18, height: 18, borderRadius: "50%", background: "var(--wc-green)", color: "#fff", fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  📷<input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => e.target.files[0] && upload(p.id, e.target.files[0])} />
                </label>
              </div>
              <div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 4 }}>
                  <strong style={{ color: "var(--wc-navy)" }}>{p.full_name}</strong>
                  <span className="badge" style={{ background: p.is_active ? "#dcfce7" : "#fee2e2", color: p.is_active ? "#15803d" : "#991b1b" }}>{p.is_active ? "Active" : "Inactive"}</span>
                  {p.is_verified && <span className="badge" style={{ background: "#eff8ff", color: "var(--wc-teal)" }}>Verified</span>}
                </div>
                <PhysioBadge qualification={p.qualification} />
                <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--wc-muted)" }}>
                  {[p.specialization, p.city, p.mode, formatFeeRange(p.consultation_fee, p.consultation_fee_to), p.email, p.login_email && `Login: ${p.login_email}`].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
            <div className="ad-card-actions">
              <button className="btn-sm btn-navy" onClick={() => setEditing(p)}>✏️ Edit</button>
              <DeleteButton small label="Delete" confirmText={`Delete ${p.full_name}? This is only allowed when they have no bookings.`}
                onDelete={async () => {
                  try { await physioRequest(`/admin/${p.id}`, { method: "DELETE" }); load(); }
                  catch (err) { showToast(err.message, "error"); }
                }} />
            </div>
          </div>
        </div>
      ))}
      {(adding || editing) && (
        <PhysioForm initial={editing} onClose={() => { setAdding(false); setEditing(null); }} onSaved={load} />
      )}
    </div>
  );
}
