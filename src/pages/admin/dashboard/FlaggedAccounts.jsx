import { useState, useEffect } from "react";
import { adminFetch, API, Spinner, SectionHead, DeleteButton, PaginationBar } from "./shared";

/**
 * admin/dashboard/FlaggedAccounts.jsx — accounts an admin has flagged
 * (from the Patients tab) as "not actually a patient", almost always
 * a hospital/nursing home/clinic that signed up through the old
 * Hospital OTP portal before commit d8bbae4 removed it. That old flow
 * silently created a real Patient ID for them with portal_type left
 * at the 'healthcare' default, so there's no automatic way to tell
 * these apart from a genuine patient — hence the manual flag.
 *
 * Reuses GET /admin/patients with flagged=true so this tab stays in
 * sync with the paginated Patients list and is not limited to 200 rows.
 */
const PAGE_SIZE = 20;

export default function FlaggedAccounts({ token }) {
  const [data,    setData]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId,  setBusyId]  = useState(null);
  const [page,    setPage]    = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const load = async (p = page) => {
    setLoading(true);
    try {
      const res  = await adminFetch(`${API}/admin/patients?flagged=true&page=${p}&page_size=${PAGE_SIZE}`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      setData(json.patients || []);
      setTotalCount(json.total || 0);
      setTotalPages(Math.max(1, Math.ceil((json.total || 0) / PAGE_SIZE)));
    } catch { setData([]); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(1); }, []);

  const unflag = async (p) => {
    if (busyId) return;
    setBusyId(p.id);
    try {
      const res = await adminFetch(`${API}/admin/patients/${p.id}/flag-business`, {
        method: "PUT", headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) load(page);
      else alert("Couldn't unflag this account.");
    } catch { alert("Couldn't unflag this account."); }
    finally { setBusyId(null); }
  };

  return (
    <div>
      <SectionHead title="Flagged Accounts" count={totalCount} />
      <div style={{background:"#fffbeb",border:"1px solid #fcd34d",borderRadius:"10px",
        padding:"10px 14px",marginBottom:"16px"}}>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#92400e",margin:0}}>
          Accounts here were flagged from the Patients tab as hospitals, nursing homes, or other
          businesses that ended up with a patient account by mistake (usually a leftover from
          before the Hospital OTP portal was removed). They're hidden from the Patients list.
          Unflag to send an account back to Patients, or delete it if it's not needed.
        </p>
      </div>

      {loading ? <Spinner /> : data.length === 0 ? (
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#6b7688"}}>
          No flagged accounts right now.
        </p>
      ) : data.map(p => (
        <div key={p.id} className="data-row">
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"center",flexWrap:"wrap",gap:"8px"}}>
            <div>
              <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-navy)"}}>
                {p.full_name || "—"}
              </strong>
              <div style={{display:"flex",gap:"12px",flexWrap:"wrap",marginTop:"4px"}}>
                {[p.email, p.mobile, p.created_at ? `Joined ${new Date(p.created_at).toLocaleDateString("en-IN")}` : null]
                  .filter(Boolean).map((v,i)=>(
                    <span key={i} style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)"}}>{v}</span>
                  ))}
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:"8px",flexShrink:0,flexWrap:"wrap"}}>
              <button onClick={()=>unflag(p)} disabled={busyId===p.id}
                style={{padding:"6px 14px",borderRadius:"8px",
                  background:"var(--wc-sage)",border:"1.5px solid #86efac",
                  color:"var(--wc-green)",fontFamily:"'Inter',sans-serif",
                  fontSize:"12px",fontWeight:"600",cursor:busyId===p.id?"wait":"pointer",whiteSpace:"nowrap",
                  opacity:busyId===p.id?0.6:1}}>
                ↩️ Unflag — send back to Patients
              </button>
              <DeleteButton small
                confirmText={`Permanently delete "${p.full_name||"this account"}"? This cannot be undone.`}
                onDelete={async()=>{
                  const res=await adminFetch(`${API}/admin/patients/${p.id}`,{method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
                  if(res.ok) load(page); else alert("Couldn't delete this account.");
                }}/>
            </div>
          </div>
        </div>
      ))}
      <PaginationBar page={page} totalPages={totalPages} loading={loading}
        onPrev={()=>{ const p=page-1; setPage(p); load(p); }}
        onNext={()=>{ const p=page+1; setPage(p); load(p); }} />
    </div>
  );
}
