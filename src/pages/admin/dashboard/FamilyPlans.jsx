/**
 * admin/dashboard/FamilyPlans.jsx — Admin management for Family Health
 * Plan catalogs and the patient-dashboard Family Plan tile toggle.
 */
import { useState, useEffect } from "react";
import { showToast } from "../../../components/Toast";
import { adminFetch, API, Spinner, ToggleSwitch } from "./shared";

function emptyPlanForm() {
  return { name: "", description: "", monthly_amount: "", annual_amount: "", consultations_included: "", max_family_members: 1, is_active: true, sort_order: 999 };
}

export default function FamilyPlans({ token }) {
  const [familyPlanTileEnabled, setFamilyPlanTileEnabled] = useState(false);
  const [togglingFamilyPlanSetting, setTogglingFamilyPlanSetting] = useState(false);

  useEffect(() => {
    adminFetch(`${API}/patient-dashboard-settings`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => setFamilyPlanTileEnabled(!!j.family_plan_enabled))
      .catch(() => {});
  }, [token]);

  const toggleFamilyPlanTile = async () => {
    const next = !familyPlanTileEnabled;
    setTogglingFamilyPlanSetting(true);
    setFamilyPlanTileEnabled(next);
    try {
      const res = await adminFetch(`${API}/admin/patient-dashboard-settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ family_plan_enabled: next }),
      });
      if (!res.ok) setFamilyPlanTileEnabled(!next);
    } catch {
      setFamilyPlanTileEnabled(!next);
    } finally {
      setTogglingFamilyPlanSetting(false);
    }
  };

  return (
    <div>
      <h1 style={{ fontFamily: "'Manrope',sans-serif", fontSize: 26, color: "var(--wc-navy)", margin: "0 0 4px" }}>
        Family Plans
      </h1>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px",
        background: "#fff", border: "1.5px solid var(--wc-border)", borderRadius: "12px", padding: "14px 18px", margin: "18px 0" }}>
        <div>
          <p style={{ fontFamily: "'Inter',sans-serif", fontWeight: "700", fontSize: "13.5px", color: "var(--wc-navy)", margin: "0 0 3px" }}>
            Show "Family Plan" to patients
          </p>
          <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", color: "#6b7688", margin: 0 }}>
            When off, the "Family Plan" quick action is hidden from the patient dashboard entirely.
          </p>
        </div>
        <ToggleSwitch checked={familyPlanTileEnabled} onChange={toggleFamilyPlanTile}
          disabled={togglingFamilyPlanSetting} label="Toggle Family Plan visibility for patients" />
      </div>
      <FamilyPlansTab token={token} />
    </div>
  );
}

function FamilyPlansTab({ token }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyPlanForm());
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`${API}/admin/individual-plans`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      setPlans(json.plans || []);
    } catch { setPlans([]); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchAll(); }, []);

  const openNew = () => { setEditing(null); setForm(emptyPlanForm()); setShowForm(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ ...p, monthly_amount: String(p.monthly_amount), annual_amount: p.annual_amount ? String(p.annual_amount) : "", consultations_included: String(p.consultations_included) });
    setShowForm(true);
  };

  const save = async () => {
    if (!form.name.trim() || !form.monthly_amount || !form.consultations_included) { showToast("Name, monthly price, and consultations are required.", "info"); return; }
    setSaving(true);
    try {
      const body = {
        ...form,
        monthly_amount: Number(form.monthly_amount),
        annual_amount: form.annual_amount ? Number(form.annual_amount) : null,
        consultations_included: Number(form.consultations_included),
        max_family_members: Number(form.max_family_members) || 1,
        sort_order: Number(form.sort_order) || 999,
      };
      const url = editing ? `${API}/admin/individual-plans/${editing.id}` : `${API}/admin/individual-plans`;
      const res = await adminFetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) { showToast(json.detail || "Couldn't save plan.", "error"); return; }
      showToast(editing ? "Plan updated." : "Plan created.", "success");
      setShowForm(false); fetchAll();
    } catch { showToast("Network error.", "error"); }
    finally { setSaving(false); }
  };

  const inp = { width: "100%", border: "1.5px solid var(--wc-border)", borderRadius: 8, padding: "9px 11px", fontFamily: "'Inter',sans-serif", fontSize: 13.5, marginBottom: 10 };

  return (
    <div>
      <button onClick={openNew} style={{ background: "var(--wc-green)", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 13, cursor: "pointer", marginBottom: 14 }}>
        + Add Plan
      </button>
      {loading ? <Spinner /> : (
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", minWidth: "560px", borderCollapse: "collapse", background: "#fff", borderRadius: 10 }}>
          <thead><tr style={{ background: "var(--wc-warm-white)" }}>
            <th style={th}>Name</th><th style={th}>Monthly</th><th style={th}>Annual</th><th style={th}>Consultations</th><th style={th}>Status</th><th style={th}>Actions</th>
          </tr></thead>
          <tbody>
            {plans.map((p) => (
              <tr key={p.id} style={{ borderTop: "1px solid #f1f5f9" }}>
                <td style={td}>{p.name}</td>
                <td style={td}>₹{p.monthly_amount}</td>
                <td style={td}>{p.annual_amount ? `₹${p.annual_amount}` : "—"}</td>
                <td style={td}>{p.consultations_included}</td>
                <td style={td}>{p.is_active ? "Active" : "Inactive"}</td>
                <td style={td}><button onClick={() => openEdit(p)} style={{ background: "none", border: "none", color: "var(--wc-teal)", cursor: "pointer", fontWeight: 700, fontSize: 12.5 }}>Edit</button></td>
              </tr>
            ))}
            {!plans.length && <tr><td colSpan={6} style={{ ...td, textAlign: "center", color: "#94a3b8" }}>No plans yet.</td></tr>}
          </tbody>
        </table></div>
      )}

      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(18,59,74,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 14, padding: "22px 22px 0", width: "100%", maxWidth: 440, maxHeight: "85svh", overflowY: "auto", display: "flex", flexDirection: "column" }}>
            <h3 style={{ marginTop: 0 }}>{editing ? "Edit Plan" : "Add Plan"}</h3>
            <input style={inp} placeholder="Plan name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} />
            <input style={inp} placeholder="Description" value={form.description || ""} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} />
            <input style={inp} type="number" placeholder="Monthly amount (₹)" value={form.monthly_amount} onChange={(e) => setForm(f => ({ ...f, monthly_amount: e.target.value }))} />
            <input style={inp} type="number" placeholder="Annual amount (₹, optional)" value={form.annual_amount || ""} onChange={(e) => setForm(f => ({ ...f, annual_amount: e.target.value }))} />
            <input style={inp} type="number" placeholder="Consultations included per cycle" value={form.consultations_included} onChange={(e) => setForm(f => ({ ...f, consultations_included: e.target.value }))} />
            <input style={inp} type="number" placeholder="Max family members covered" value={form.max_family_members} onChange={(e) => setForm(f => ({ ...f, max_family_members: e.target.value }))} />
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, marginBottom: 14 }}>
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm(f => ({ ...f, is_active: e.target.checked }))} /> Active
            </label>
            <div style={{ display: "flex", gap: 8, position: "sticky", bottom: 0, background: "#fff", padding: "14px 0 22px", marginTop: "auto" }}>
              <button onClick={save} disabled={saving} style={{ flex: 1, background: "var(--wc-green)", color: "#fff", border: "none", borderRadius: 8, padding: 11, fontWeight: 700, cursor: "pointer" }}>{saving ? "Saving…" : "Save"}</button>
              <button onClick={() => setShowForm(false)} style={{ padding: "11px 18px", borderRadius: 8, border: "1.5px solid var(--wc-border)", background: "#fff", cursor: "pointer" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const th = { textAlign: "left", padding: "10px 12px", fontSize: 11.5, textTransform: "uppercase", color: "var(--wc-muted)", fontFamily: "'Inter',sans-serif" };
const td = { padding: "11px 12px", fontSize: 13, fontFamily: "'Inter',sans-serif" };
