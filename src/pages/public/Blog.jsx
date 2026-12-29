import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRoleBooking, RoleModal } from "../../components/RoleModal";
import { Link } from "react-router-dom";
import SEO, { breadcrumbJsonLd } from "../../components/SEO";
import SeoGuide from "../../components/SeoGuide";
import { PAGE_KEYWORDS } from "../../constants/seoKeywords";
import QuickEnquiryForm from "../../components/QuickEnquiryForm";
import { blogCoverUrl } from "../../utils/blogCover";
import { fetchWithRetry } from "../../utils/fetchRetry";
import ListSkeleton from "../../components/ListSkeleton";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G=`
.bl{font-family:'Inter',sans-serif;color:#1e293b;overflow-x:hidden;}
.bl *{box-sizing:border-box;} .bl a{text-decoration:none;}
.bl h1,.bl h2,.bl h3{font-family:'Manrope',sans-serif;}
.bl-card{background:#fff;border:1px solid var(--wc-border);border-radius:16px;overflow:hidden;
  box-shadow:var(--sh-sm);transition:transform .2s,box-shadow .2s;display:flex;flex-direction:column;}
.bl-card:hover{transform:translateY(-3px);box-shadow:0 12px 32px rgba(18,59,74,.12);}
`;
const W=({children,s={}})=><div style={{maxWidth:"1200px",margin:"0 auto",padding:"0 24px",...s}}>{children}</div>;

// Module-level — content is identical regardless of which page of
// posts is showing, and this page has pagination state that would
// otherwise recreate this object (and re-fire SEO's effect) on every
// page change.
const BLOG_DESCRIPTION = "Patient care guides on hair fall treatment, acne removal, scar removal, best skin whitening searches, pigmentation and cosmetic care, plus when to book an online consultation.";

const BLOG_JSONLD = [
  breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }]),
  {
    "@type": "Blog",
    "name": "We Care 4 'all' Blog",
    "description": BLOG_DESCRIPTION,
    "url": "https://www.wecare4all.in/blog",
    "publisher": { "@type": "MedicalBusiness", "name": "We Care 4 'all'", "url": "https://www.wecare4all.in/" },
  },
];

const BLOG_GUIDE = [
  {
    title: "Hair fall and acne",
    text: "Hair fall and acne can have several causes. Before choosing a hair fall treatment or acne remedy, a dermatologist can assess what is behind it.",
    link: { to: "/doctors", label: "Find a dermatologist" },
  },
  {
    title: "Scars and pigmentation concerns",
    text: "If you are researching scar removal or the best cosmetic care for pigmentation concerns, ask a qualified specialist which options suit your skin and what results to expect.",
    link: { to: "/second-opinion", label: "Get a second opinion" },
  },
  {
    title: "From reading to the next step",
    text: "Articles offer general information. If you are unsure which kind of care you need, our team can point you in the right direction.",
    link: { to: "/healthcare-consultancy", label: "Explore healthcare consultancy" },
  },
];

export default function Blog(){
  const { t } = useTranslation();
  const { showModal, handleBookingClick, closeModal, role, navigate } = useRoleBooking();
  const [posts, setPosts]     = useState(null); // null = loading
  const [total, setTotal]     = useState(0);
  const [page, setPage]       = useState(1);
  const PAGE_SIZE = 12;

  useEffect(()=>{window.scrollTo(0,0);},[]);

  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    (async () => {
      setPosts(null);
      setLoadError(false);
      try {
        const res  = await fetchWithRetry(`${API}/blog/posts?page=${page}&page_size=${PAGE_SIZE}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setPosts(json.posts || []);
        setTotal(json.total || 0);
      } catch {
        setPosts([]);
        setLoadError(true);
      }
    })();
  }, [page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return(
    <div className="bl">
      <style>{G}</style>
      <SEO title="Health Blog & Patient Care Guides" path="/blog"
        description={BLOG_DESCRIPTION}
        keywords={PAGE_KEYWORDS.blog}
        jsonLd={BLOG_JSONLD} />
      <section style={{background:"linear-gradient(135deg,var(--wc-navy-deepest),var(--wc-navy) 60%,var(--wc-navy-deep))",paddingTop:"40px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,backgroundImage:"radial-gradient(rgba(255,255,255,.03) 1px,transparent 1px)",backgroundSize:"36px 36px",pointerEvents:"none"}}/>
        <W s={{padding:"52px 24px 80px"}}>
          <div style={{display:"flex",gap:"8px",alignItems:"center",marginBottom:"20px"}}>
            <Link to="/" style={{color:"rgba(255,255,255,.5)",fontSize:"13px",fontFamily:"'Inter',sans-serif"}}>{t("nav.home")}</Link>
            <span style={{color:"rgba(255,255,255,.25)"}}>/</span>
            <span style={{color:"var(--wc-green-pale)",fontSize:"13px",fontFamily:"'Inter',sans-serif"}}>{t("blogPage.breadcrumbBlog")}</span>
          </div>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",color:"var(--wc-green-pale)",letterSpacing:"2px",textTransform:"uppercase",marginBottom:"14px"}}>{t("blogPage.eyebrow")}</p>
          <h1 style={{fontFamily:"'Manrope',sans-serif",fontSize:"clamp(34px,5vw,58px)",fontWeight:"700",color:"#fff",lineHeight:"1.1",marginBottom:"14px"}}>
            {t("blogPage.heroTitle1")}<br/><span style={{color:"var(--wc-green-lighter)"}}>{t("blogPage.heroTitle2")}</span>
          </h1>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"17px",color:"rgba(255,255,255,.68)",lineHeight:"1.78",maxWidth:"490px",fontWeight:"300"}}>
            {t("blogPage.heroSubtitle")}
          </p>
        </W>
        <svg viewBox="0 0 1440 60" xmlns="http://www.w3.org/2000/svg" style={{display:"block",width:"100%",marginBottom:"-2px"}}>
          <path d="M0,44 C360,80 1080,10 1440,44 L1440,60 L0,60 Z" fill="#f0f6fc"/>
        </svg>
      </section>
      <section style={{background:"#f0f6fc",padding:"60px 0 80px"}}>
        <W>
          {posts === null ? (
            <div style={{padding:"12px 0 40px"}}>
              <ListSkeleton count={6} height={240} />
              <p style={{textAlign:"center",padding:"16px 0 0",color:"#6b7688",
                fontFamily:"'Inter',sans-serif"}}>{t("blogPage.loading")}</p>
            </div>
          ) : loadError ? (
            <div style={{textAlign:"center",padding:"60px 0"}}>
              <h3 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"6px"}}>
                Couldn't load articles
              </h3>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-muted)"}}>
                Please try again in a moment.
              </p>
            </div>
          ) : posts.length === 0 ? (
            <div style={{textAlign:"center",padding:"60px 0"}}>
              <div style={{fontSize:"40px",marginBottom:"12px"}}>📝</div>
              <h3 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"6px"}}>
                {t("blogPage.emptyTitle")}
              </h3>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-muted)"}}>
                {t("blogPage.emptySub")}
              </p>
            </div>
          ) : (
            <>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(300px,100%),1fr))",gap:"22px",marginBottom:"36px"}}>
                {posts.map(p => {
                  const cover = blogCoverUrl(p);
                  return (
                  <Link key={p.id} to={`/blog/${p.slug}`} className="bl-card">
                    {cover ? (
                      <img src={cover} alt={p.title ? `Cover for "${p.title}"` : "Blog article cover"} loading="lazy"
                        onError={(e) => { e.currentTarget.style.display = "none"; e.currentTarget.nextSibling.style.display = "flex"; }}
                        style={{width:"100%",height:"170px",objectFit:"cover"}}/>
                    ) : null}
                    <div style={{width:"100%",height:"170px",background:"linear-gradient(135deg,var(--wc-sage),#eff8ff)",
                      display: cover ? "none" : "flex",alignItems:"center",justifyContent:"center",fontSize:"36px"}}>📄</div>
                    <div style={{padding:"18px 20px",flex:1,display:"flex",flexDirection:"column"}}>
                      {p.published_at && (
                        <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                          color:"var(--wc-green)",fontWeight:"600",marginBottom:"6px"}}>
                          {new Date(p.published_at).toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})}
                        </span>
                      )}
                      <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",
                        margin:"0 0 8px",lineHeight:"1.35"}}>{p.title}</h3>
                      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)",
                        lineHeight:"1.6",margin:"0 0 12px",flex:1,
                        display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden"}}>
                        {p.excerpt}
                      </p>
                      <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                        fontWeight:"700",color:"var(--wc-green)"}}>{t("blogPage.readMore")}</span>
                    </div>
                  </Link>
                  );
                })}
              </div>
              {totalPages > 1 && (
                <div style={{display:"flex",justifyContent:"center",gap:"10px"}}>
                  <button disabled={page<=1} onClick={()=>{setPage(p=>p-1);window.scrollTo(0,0);}}
                    style={{padding:"9px 18px",borderRadius:"8px",border:"1px solid var(--wc-border)",
                      background:"#fff",color:"#374151",fontFamily:"'Inter',sans-serif",
                      fontWeight:"600",fontSize:"13px",cursor:page<=1?"default":"pointer",
                      opacity:page<=1?0.5:1}}>{t("blogPage.previous")}</button>
                  <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                    color:"var(--wc-muted)",alignSelf:"center"}}>{t("blogPage.pageOf",{page,totalPages})}</span>
                  <button disabled={page>=totalPages} onClick={()=>{setPage(p=>p+1);window.scrollTo(0,0);}}
                    style={{padding:"9px 18px",borderRadius:"8px",border:"1px solid var(--wc-border)",
                      background:"#fff",color:"#374151",fontFamily:"'Inter',sans-serif",
                      fontWeight:"600",fontSize:"13px",cursor:page>=totalPages?"default":"pointer",
                      opacity:page>=totalPages?0.5:1}}>{t("blogPage.next")}</button>
                </div>
              )}
            </>
          )}
        </W>
      </section>
      <SeoGuide heading="Common questions about skin and hair care" items={BLOG_GUIDE} />
      <section style={{background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",padding:"52px 24px"}}>
        <div style={{maxWidth:"640px",margin:"0 auto",textAlign:"center"}}>
          <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:"28px",fontWeight:"700",color:"#fff",margin:"0 0 10px"}}>{t("blogPage.ctaTitle")}</h3>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"15px",color:"rgba(255,255,255,.65)",marginBottom:"24px"}}>{t("blogPage.ctaSub")}</p>
          <div style={{display:"flex",gap:"12px",justifyContent:"center",flexWrap:"wrap"}}>
            <><button onClick={handleBookingClick} style={{display:"inline-flex",alignItems:"center",gap:"8px",background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"15px",padding:"13px 28px",borderRadius:"8px",border:"none",cursor:"pointer"}}>{t("blogPage.bookConsultation")}</button><RoleModal show={showModal} role={role} onLogin={()=>{closeModal();navigate("/login");}} onCancel={closeModal}/></>
            <Link to="/second-opinion" style={{display:"inline-flex",alignItems:"center",gap:"8px",background:"transparent",border:"1.5px solid rgba(255,255,255,.30)",color:"#fff",fontFamily:"'Inter',sans-serif",fontWeight:"500",fontSize:"15px",padding:"13px 26px",borderRadius:"8px",textDecoration:"none"}}>Consult / Second Opinion</Link>
          </div>
        </div>
      </section>
      <section style={{padding:"36px 16px 56px",background:"#f0f6fc"}}>
        <div style={{maxWidth:"720px",margin:"0 auto"}}>
          <QuickEnquiryForm
            subject="Blog Reader Enquiry"
            heading="Have a question after reading?"
            sub="Share your name and mobile number. Our care team will call you back — no account needed."
            cta="Ask Our Care Team"
          />
        </div>
      </section>
    </div>
  );
}
