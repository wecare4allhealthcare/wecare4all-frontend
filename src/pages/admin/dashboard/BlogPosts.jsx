/**
 * admin/dashboard/BlogPosts.jsx — Admin creates/edits/publishes blog
 * posts directly (client requirement), and can one-time/repeatably
 * import existing posts from the Blogger account as drafts to review.
 * See migration_009_add_blog_posts.sql for the full architecture
 * rationale (self-hosted CMS instead of continuing to rely on Blogger
 * or a third-party embed widget).
 */
import { useEffect, useRef, useState } from "react";
import { API, SectionHead } from "./shared";
import { blogCoverUrl, uploadedBlogImageUrl } from "../../../utils/blogCover";

// Backend needs GOOGLE_BLOGGER_API_KEY + BLOGGER_BLOG_ID in .env before
// this works — flip to true once that's configured.
const SHOW_BLOGGER_IMPORT = false;

// Today's date as YYYY-MM-DD, for the date input's default value —
// matches what a fresh post would otherwise get auto-stamped with.
const todayISO = () => new Date().toISOString().slice(0, 10);

const emptyForm = {
  title: "", slug: "", excerpt: "", content_html: "", cover_image_url: "",
  author_name: "We Care 4 'all' Team", tags: "", status: "draft",
  meta_title: "", meta_description: "", published_at: todayISO(),
};

export default function BlogPosts({ token }) {
  const [list,      setList]      = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [filter,    setFilter]    = useState("all"); // all | published | draft
  const [showForm,  setShowForm]  = useState(false);
  const [editing,   setEditing]   = useState(null); // null = new, obj = edit
  const [form,      setForm]      = useState(emptyForm);
  const [saving,    setSaving]    = useState(false);
  const [err,       setErr]       = useState(null);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const contentRef = useRef(null);

  // Wraps the selected text in the content box with opening/closing tags
  // (or inserts a placeholder if nothing is selected), so the admin never
  // has to type angle brackets by hand — click "Bold", "Heading", etc.
  // instead. Keeps the textarea as plain-HTML under the hood (matches
  // what BlogPost.jsx renders with dangerouslySetInnerHTML) without
  // needing a full rich-text editor dependency.
  const wrapSelection = (before, after = before, placeholder = "text") => {
    const ta = contentRef.current;
    const value = form.content_html || "";
    const start = ta ? ta.selectionStart : value.length;
    const end   = ta ? ta.selectionEnd   : value.length;
    const selected = value.slice(start, end) || placeholder;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    setForm(f => ({ ...f, content_html: next }));
    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus();
      ta.selectionStart = start + before.length;
      ta.selectionEnd   = start + before.length + selected.length;
    });
  };

  const insertLink = () => {
    const url = window.prompt("Link URL (https://…)");
    if (!url) return;
    wrapSelection(`<a href="${url}" target="_blank" rel="noopener noreferrer">`, `</a>`, "link text");
  };

  const uploadBlogImage = async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API}/admin/blog/upload-image`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.detail || "Upload failed");
    const url = uploadedBlogImageUrl(json);
    if (!url) throw new Error("Upload succeeded but no image URL was returned");
    return url;
  };

  const insertImage = async () => {
    const pick = window.confirm("Upload an image file from this computer?\n\nOK = upload a file\nCancel = paste an image URL");
    let url = "";
    if (pick) {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/png,image/jpeg,image/webp";
      const file = await new Promise((resolve) => {
        input.onchange = () => resolve(input.files?.[0] || null);
        input.click();
      });
      if (!file) return;
      try { url = await uploadBlogImage(file); }
      catch (ex) { setErr(ex.message); return; }
    } else {
      url = window.prompt("Image URL (https://…)") || "";
    }
    if (!url) return;
    const ta = contentRef.current;
    const value = form.content_html || "";
    const start = ta ? ta.selectionStart : value.length;
    const tag = `\n<img src="${url}" alt="" />\n`;
    setForm(f => ({ ...f, content_html: value.slice(0, start) + tag + value.slice(start) }));
  };

  const uploadCoverFile = async (file) => {
    if (!file) return;
    setUploadingCover(true); setErr(null);
    try {
      const url = await uploadBlogImage(file);
      setForm(f => ({ ...f, cover_image_url: url }));
    } catch (ex) { setErr(ex.message); }
    finally { setUploadingCover(false); }
  };

  const TOOLBAR = [
    { label: "P",   title: "Paragraph",  action: () => wrapSelection("<p>", "</p>", "Write a paragraph…") },
    { label: "H2",  title: "Heading 2",  action: () => wrapSelection("<h2>", "</h2>", "Section heading") },
    { label: "H3",  title: "Heading 3",  action: () => wrapSelection("<h3>", "</h3>", "Sub-heading") },
    { label: "B",   title: "Bold",       action: () => wrapSelection("<strong>", "</strong>", "bold text") },
    { label: "• List", title: "Bulleted list", action: () => wrapSelection("<ul>\n  <li>", "</li>\n</ul>", "list item") },
    { label: "🔗 Link", title: "Insert link",  action: insertLink },
    { label: "🖼 Image", title: "Insert image", action: insertImage },
  ];

  const fetchList = async () => {
    setLoading(true);
    try {
      const res  = await fetch(`${API}/admin/blog/posts`, { headers:{ Authorization:`Bearer ${token}` }});
      const json = await res.json();
      setList(json.posts || []);
    } catch { setErr("Failed to load posts"); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchList(); }, []);

  const openNew  = () => { setEditing(null); setForm(emptyForm); setShowForm(true); setErr(null); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({
      title: p.title || "", slug: p.slug || "", excerpt: p.excerpt || "",
      content_html: p.content_html || "", cover_image_url: blogCoverUrl(p),
      author_name: p.author_name || "We Care 4 'all' Team",
      tags: (p.tags || []).join(", "), status: p.status || "draft",
      meta_title: p.meta_title || "", meta_description: p.meta_description || "",
      published_at: p.published_at ? p.published_at.slice(0, 10) : todayISO(),
    });
    setShowForm(true); setErr(null);
  };

  const save = async () => {
    if (saving || uploadingCover) return;
    if (!form.title.trim()) { setErr("Title is required"); return; }
    setSaving(true); setErr(null);
    const url    = editing ? `${API}/admin/blog/posts/${editing.id}` : `${API}/admin/blog/posts`;
    const method = editing ? "PUT" : "POST";
    const payload = {
      ...form,
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      slug: form.slug.trim() || undefined,
      cover_image_url: blogCoverUrl(form.cover_image_url) || null,
      meta_title: form.meta_title.trim() || null,
      meta_description: form.meta_description.trim() || null,
      published_at: form.published_at || undefined, // shown on the site as the post's date
    };
    try {
      const res  = await fetch(url, { method, headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!res.ok) { setErr(json.detail || "Save failed"); return; }
      setShowForm(false);
      fetchList();
    } catch { setErr("Network error"); }
    finally { setSaving(false); }
  };

  const togglePublish = async (p) => {
    if (busyId) return;
    setBusyId(p.id);
    try {
    await fetch(`${API}/admin/blog/posts/${p.id}`, {
      method:"PUT",
      headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
      body: JSON.stringify({
        title: p.title, excerpt: p.excerpt, content_html: p.content_html,
        cover_image_url: p.cover_image_url, author_name: p.author_name,
        tags: p.tags || [], slug: p.slug,
        status: p.status === "published" ? "draft" : "published",
        meta_title: p.meta_title, meta_description: p.meta_description,
        // Preserve the admin's chosen date rather than letting the
        // backend re-stamp "now" on first publish via this quick-toggle.
        published_at: p.published_at ? p.published_at.slice(0, 10) : undefined,
      }),
    });
    fetchList();
    } finally { setBusyId(null); }
  };

  const del = async (id) => {
    if (busyId) return;
    if (!window.confirm("Delete this post permanently? This can't be undone.")) return;
    setBusyId(id);
    try {
      await fetch(`${API}/admin/blog/posts/${id}`, { method:"DELETE", headers:{ Authorization:`Bearer ${token}` }});
      fetchList();
    } finally { setBusyId(null); }
  };

  const importFromBlogger = async () => {
    setImporting(true); setImportMsg(null);
    try {
      const res  = await fetch(`${API}/admin/blog/import-from-blogger`, { method:"POST", headers:{ Authorization:`Bearer ${token}` }});
      const json = await res.json();
      if (!res.ok) { setImportMsg({ ok:false, text: json.detail || "Import failed" }); return; }
      setImportMsg({ ok:true, text: json.message });
      fetchList();
    } catch { setImportMsg({ ok:false, text:"Network error" }); }
    finally { setImporting(false); }
  };

  const inp = { width:"100%", border:"1.5px solid var(--wc-border)", borderRadius:"9px", padding:"9px 12px",
    fontFamily:"'Inter',sans-serif", fontSize:"13.5px", color:"#1e293b", background:"var(--wc-warm-white)", outline:"none" };
  const lbl = { display:"block", fontFamily:"'Inter',sans-serif", fontSize:"12px", fontWeight:"600", color:"#374151", marginBottom:"5px" };

  const filtered = list.filter(p => filter === "all" ? true : p.status === filter);

  return (
    <div>
      <SectionHead title="Blog" count={list.length}/>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)",marginBottom:"16px"}}>
        Posts written here publish directly on wecare4allhealthcare's own domain — better for this
        site's own SEO than continuing to rely on Blogger or a third-party widget.
        {SHOW_BLOGGER_IMPORT && " Use \"Import from Blogger\" once to bring in existing posts as drafts to review before publishing."}
      </p>

      <div style={{display:"flex",gap:"10px",flexWrap:"wrap",marginBottom:"22px",alignItems:"center"}}>
        <button onClick={openNew}
          style={{padding:"10px 18px",borderRadius:"9px",border:"none",cursor:"pointer",
            background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
            fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px"}}>
          + New Post
        </button>
        {/* Import from Blogger requires GOOGLE_BLOGGER_API_KEY and
            BLOGGER_BLOG_ID to be set in the backend's .env, which isn't
            configured yet — the button just errors right now (see the
            red banner it used to trigger). Hidden until that's set up;
            flip SHOW_BLOGGER_IMPORT back to true to bring it back, the
            import logic itself is untouched. */}
        {SHOW_BLOGGER_IMPORT && (
          <button onClick={importFromBlogger} disabled={importing}
            style={{padding:"10px 18px",borderRadius:"9px",border:"1.5px solid var(--wc-border)",
              cursor:importing?"wait":"pointer", background:"#fff",color:"#374151",
              fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px"}}>
            {importing ? "Importing…" : "📥 Import from Blogger"}
          </button>
        )}
        <div style={{display:"flex",gap:"6px",marginLeft:"auto"}}>
          {["all","published","draft"].map(f => (
            <button key={f} onClick={()=>setFilter(f)}
              style={{padding:"7px 14px",borderRadius:"7px",
                border:filter===f?"1.5px solid var(--wc-green)":"1.5px solid var(--wc-border)",
                background:filter===f?"var(--wc-sage)":"#fff",
                color:filter===f?"var(--wc-green)":"var(--wc-muted)",
                fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"12px",cursor:"pointer"}}>
              {f==="all"?"All":f==="published"?"Published":"Drafts"}
            </button>
          ))}
        </div>
      </div>

      {importMsg && (
        <div style={{background:importMsg.ok?"var(--wc-sage)":"#fef2f2",
          border:`1px solid ${importMsg.ok?"#86efac":"#fecaca"}`,borderRadius:"9px",
          padding:"10px 14px",marginBottom:"14px",fontFamily:"'Inter',sans-serif",
          fontSize:"12.5px",color:importMsg.ok?"#15803d":"#dc2626"}}>
          {importMsg.text}
        </div>
      )}

      {err && !showForm && <p style={{color:"#dc2626",fontSize:"13px",marginBottom:"12px"}}>❌ {err}</p>}

      {/* Form modal */}
      {showForm && (
        <div style={{position:"fixed",inset:0,background:"rgba(18,59,74,.5)",zIndex:9999,
          display:"flex",alignItems:"center",justifyContent:"center",padding:"20px",overflowY:"auto"}}
          onClick={e=>e.target===e.currentTarget&&setShowForm(false)}>
          <div style={{background:"#fff",borderRadius:"16px",padding:"28px",width:"100%",maxWidth:"640px",
            boxShadow:"0 20px 60px rgba(18,59,74,.2)",maxHeight:"90vh",overflowY:"auto"}}>
            <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:"20px",fontWeight:"700",
              color:"var(--wc-navy)",margin:"0 0 20px"}}>
              {editing ? "Edit Post" : "New Post"}
            </h3>

            <label style={lbl} htmlFor="bp-title">Title *</label>
            <input id="bp-title" style={{...inp,marginBottom:"12px"}} value={form.title}
              onChange={e=>setForm(f=>({...f,title:e.target.value}))}
              placeholder="e.g. 5 Tips for Managing Diabetes at Home"/>

            <label style={lbl} htmlFor="bp-slug">URL Slug</label>
            <input id="bp-slug" style={{...inp,marginBottom:"4px"}} value={form.slug}
              onChange={e=>setForm(f=>({...f,slug:e.target.value}))}
              placeholder="Auto-generated from title if left blank"/>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#6b7688",margin:"0 0 12px"}}>
              Final URL: wecare4allhealthcare.in/blog/{form.slug || "your-title-here"}
            </p>

            <label style={lbl} htmlFor="bp-excerpt">Excerpt (shown on the blog list page)</label>
            <textarea id="bp-excerpt" style={{...inp,marginBottom:"12px"}} rows={2} value={form.excerpt}
              onChange={e=>setForm(f=>({...f,excerpt:e.target.value}))}
              placeholder="A short 1-2 sentence summary"/>

            <label style={lbl} htmlFor="bp-content">Content (HTML) *</label>
            <div style={{display:"flex",flexWrap:"wrap",gap:"6px",marginBottom:"6px"}}>
              {TOOLBAR.map(b => (
                <button key={b.label} type="button" title={b.title} onClick={b.action}
                  style={{padding:"6px 11px",borderRadius:"7px",border:"1.5px solid var(--wc-border)",
                    background:"var(--wc-warm-white)",cursor:"pointer",fontFamily:"'Inter',sans-serif",
                    fontSize:"12px",fontWeight:"700",color:"#374151"}}>
                  {b.label}
                </button>
              ))}
            </div>
            <textarea id="bp-content" ref={contentRef} style={{...inp,marginBottom:"4px",fontFamily:"monospace",fontSize:"12.5px"}}
              rows={10} value={form.content_html}
              onChange={e=>setForm(f=>({...f,content_html:e.target.value}))}
              placeholder="<p>Write your article here. Basic HTML tags (p, h2, h3, ul, li, a, img, strong) are supported.</p>"/>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#6b7688",margin:"0 0 12px"}}>
              Tip: type or paste your text first, then select a bit of it and click a button above (e.g. select a line, click H2) — no need to type the HTML tags yourself.
            </p>

            <label style={lbl} htmlFor="bp-cover">Cover Image</label>
            <div style={{display:"flex",gap:"8px",flexWrap:"wrap",marginBottom:"8px",alignItems:"center"}}>
              <label style={{padding:"8px 12px",borderRadius:"8px",background:"var(--wc-navy)",color:"#fff",
                fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",cursor:"pointer"}}>
                {uploadingCover ? "Uploading…" : "Upload image file"}
                <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploadingCover || saving} style={{display:"none"}}
                  onChange={e=>uploadCoverFile(e.target.files?.[0])}/>
              </label>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688"}}>or paste a URL</span>
            </div>
            <input id="bp-cover" style={{...inp,marginBottom:"12px"}} value={form.cover_image_url}
              onChange={e=>setForm(f=>({...f,cover_image_url:e.target.value}))}
              placeholder="https://…"/>
            {blogCoverUrl(form.cover_image_url) ? (
              <img src={blogCoverUrl(form.cover_image_url)} alt="Cover preview"
                style={{width:"100%",maxHeight:"160px",objectFit:"cover",borderRadius:"10px",marginBottom:"12px"}}/>
            ) : (
              <div style={{width:"100%",height:"90px",borderRadius:"10px",marginBottom:"12px",
                background:"var(--wc-warm-white)",border:"1px dashed var(--wc-border)",
                display:"flex",alignItems:"center",justifyContent:"center",
                fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688"}}>
                {uploadingCover ? "Uploading…" : "No cover image yet"}
              </div>
            )}

            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px",marginBottom:"12px"}}>
              <div>
                <label style={lbl} htmlFor="bp-author">Author Name</label>
                <input id="bp-author" style={inp} value={form.author_name}
                  onChange={e=>setForm(f=>({...f,author_name:e.target.value}))}/>
              </div>
              <div>
                <label style={lbl} htmlFor="bp-tags">Tags (comma-separated)</label>
                <input id="bp-tags" style={inp} value={form.tags}
                  onChange={e=>setForm(f=>({...f,tags:e.target.value}))}
                  placeholder="diabetes, home care"/>
              </div>
            </div>

            <details style={{marginBottom:"14px"}}>
              <summary style={{...lbl,cursor:"pointer",marginBottom:"8px"}}>SEO (optional — falls back to title/excerpt)</summary>
              <label style={lbl} htmlFor="bp-meta-title">Meta Title</label>
              <input id="bp-meta-title" style={{...inp,marginBottom:"10px"}} value={form.meta_title}
                onChange={e=>setForm(f=>({...f,meta_title:e.target.value}))}/>
              <label style={lbl} htmlFor="bp-meta-desc">Meta Description</label>
              <textarea id="bp-meta-desc" style={inp} rows={2} value={form.meta_description}
                onChange={e=>setForm(f=>({...f,meta_description:e.target.value}))}/>
            </details>

            <label style={lbl} htmlFor="bp-date">Post Date (shown on the site)</label>
            <input id="bp-date" type="date" style={{...inp,marginBottom:"6px",maxWidth:"200px"}}
              value={form.published_at} onChange={e=>setForm(f=>({...f,published_at:e.target.value}))}/>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#6b7688",margin:"0 0 16px"}}>
              This is the date visitors see on the blog list and post page — set it to any date, past or future, instead of always using today.
            </p>

            <label style={{display:"flex",alignItems:"center",gap:"8px",fontFamily:"'Inter',sans-serif",
              fontSize:"13px",fontWeight:"600",color:"#374151",marginBottom:"20px",cursor:"pointer"}}>
              <input type="checkbox" checked={form.status==="published"}
                onChange={e=>setForm(f=>({...f,status:e.target.checked?"published":"draft"}))}/>
              Published (visible to visitors)
            </label>

            {err && <p style={{color:"#dc2626",fontSize:"12.5px",marginBottom:"12px"}}>❌ {err}</p>}

            <div style={{display:"flex",gap:"10px"}}>
              <button onClick={()=>setShowForm(false)}
                style={{flex:1,padding:"10px",borderRadius:"9px",border:"1.5px solid var(--wc-border)",
                  background:"var(--wc-warm-white)",fontFamily:"'Inter',sans-serif",fontWeight:"600",
                  fontSize:"13px",color:"var(--wc-muted)",cursor:"pointer"}}>
                Cancel
              </button>
              <button onClick={save} disabled={saving || uploadingCover}
                style={{flex:1,padding:"10px",borderRadius:"9px",border:"none",cursor:(saving||uploadingCover)?"not-allowed":"pointer",
                  background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                  fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px",opacity:(saving||uploadingCover)?0.6:1}}>
                {uploadingCover ? "Uploading…" : saving ? "Saving…" : editing ? "Save Changes" : "Create Post"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div style={{padding:"40px",textAlign:"center"}}>
          <div style={{width:"28px",height:"28px",border:"3px solid var(--wc-border)",
            borderTop:"3px solid var(--wc-green)",borderRadius:"50%",animation:"spin .8s linear infinite",margin:"0 auto"}}/>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{textAlign:"center",padding:"40px",color:"#6b7688",fontFamily:"'Inter',sans-serif"}}>
          No posts {filter !== "all" ? `(${filter})` : ""} yet.
        </div>
      ) : (
        filtered.map(p => (
          <div key={p.id} style={{background:"#fff",border:"1.5px solid var(--wc-border)",
            borderRadius:"12px",padding:"16px 18px",marginBottom:"12px",
            display:"flex",flexWrap:"wrap",justifyContent:"space-between",
            alignItems:"center",gap:"14px"}}>
            <div style={{flex:"1 1 260px",minWidth:0}}>
              <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"8px",flexWrap:"wrap"}}>
                <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14.5px",color:"var(--wc-navy)"}}>{p.title}</strong>
                <span style={{fontSize:"10px",fontWeight:"700",padding:"3px 10px",borderRadius:"50px",
                  fontFamily:"'Inter',sans-serif",
                  background:p.status==="published"?"#dcfce7":"#fef9c3",
                  color:p.status==="published"?"#15803d":"#854d0e"}}>
                  {p.status==="published"?"Published":"Draft"}
                </span>
                {p.source==="blogger_import" && (
                  <span style={{fontSize:"10px",fontWeight:"700",padding:"3px 10px",borderRadius:"50px",
                    fontFamily:"'Inter',sans-serif",background:"#eff8ff",color:"var(--wc-teal)"}}>
                    From Blogger
                  </span>
                )}
              </div>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"#94a3b8",margin:0}}>
                /blog/{p.slug}
                {p.published_at && (
                  <span style={{marginLeft:"10px",color:"#b0bcce"}}>
                    · {new Date(p.published_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
                  </span>
                )}
              </p>
            </div>
            <div style={{display:"flex",gap:"8px",flexWrap:"wrap",flexShrink:0}}>
              <button onClick={()=>togglePublish(p)} disabled={!!busyId}
                style={{padding:"7px 14px",borderRadius:"7px",border:"none",cursor:busyId?"not-allowed":"pointer",
                  fontSize:"11.5px",fontWeight:"700",fontFamily:"'Inter',sans-serif",
                  background:p.status==="published"?"#fef9c3":"#dcfce7",
                  color:p.status==="published"?"#92400e":"#15803d",opacity:busyId?0.6:1}}>
                {busyId===p.id ? "Saving..." : p.status==="published"?"Unpublish":"Publish"}
              </button>
              <button onClick={()=>openEdit(p)} disabled={!!busyId}
                style={{padding:"7px 14px",borderRadius:"7px",border:"none",cursor:busyId?"not-allowed":"pointer",
                  fontSize:"11.5px",fontWeight:"700",fontFamily:"'Inter',sans-serif",
                  background:"#eff8ff",color:"var(--wc-teal)",opacity:busyId?0.6:1}}>
                Edit
              </button>
              <button onClick={()=>del(p.id)} disabled={!!busyId}
                style={{padding:"7px 14px",borderRadius:"7px",border:"none",cursor:busyId?"not-allowed":"pointer",
                  fontSize:"11.5px",fontWeight:"700",fontFamily:"'Inter',sans-serif",
                  background:"#fee2e2",color:"#dc2626",opacity:busyId?0.6:1}}>
                {busyId===p.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
