import { useState } from "react";

/* Hospital banner carousel shared by HospitalProfile.jsx and
   OurHospitals.jsx. Defaults match HospitalProfile; OurHospitals passes
   its own sizing and the dotClassName styled in its page CSS. */
export default function BannerSlider({
  banners,
  height = "280px",
  frameStyle = {borderRadius:"14px",boxShadow:"0 4px 20px rgba(18,59,74,.12)"},
  overlayOpacity = ".3",
  inset = "12px",
  arrowSize = "34px",
  arrowFontSize = "18px",
  dotClassName,
}) {
  const [idx, setIdx] = useState(0);
  if (!banners?.length) return null;
  const url = banners[idx]?.url || banners[idx];
  const arrowStyle = {position:"absolute",top:"50%",transform:"translateY(-50%)",
    width:arrowSize,height:arrowSize,borderRadius:"50%",background:"rgba(255,255,255,.85)",
    border:"none",cursor:"pointer",fontSize:arrowFontSize,display:"flex",
    alignItems:"center",justifyContent:"center"};
  return (
    <div style={{position:"relative",overflow:"hidden",...frameStyle,background:"var(--wc-navy)"}}>
      {/* Fixed (Aug 2026 — "hospital photo and banner not showing
          fully"): objectFit:"cover" was cropping banner images to fill
          the fixed height, cutting off parts of the design
          (e.g. "Our Services" text running off the right edge) that
          were fully visible in the hospital's own dashboard preview.
          contain shows the whole banner, letterboxed on the navy
          background above rather than cropped. */}
      <img loading="lazy" src={url} alt={`Banner ${idx+1}`}
        style={{width:"100%",height,objectFit:"contain",display:"block"}}/>
      <div style={{position:"absolute",inset:0,
        background:`linear-gradient(to top,rgba(18,59,74,${overlayOpacity}),transparent)`}}/>
      {banners.length > 1 && (
        <>
          <button onClick={()=>setIdx(i=>(i-1+banners.length)%banners.length)}
            style={{...arrowStyle,left:inset}}>‹</button>
          <button onClick={()=>setIdx(i=>(i+1)%banners.length)}
            style={{...arrowStyle,right:inset}}>›</button>
          <div style={{position:"absolute",bottom:inset,left:"50%",
            transform:"translateX(-50%)",display:"flex",gap:"6px"}}>
            {banners.map((_,i)=>{
              const width = i===idx?"20px":"8px";
              const background = i===idx?"#fff":"rgba(255,255,255,.5)";
              return (
                <button key={i} className={dotClassName} onClick={()=>setIdx(i)}
                  style={dotClassName
                    ? {background,width}
                    : {width,height:"8px",borderRadius:"4px",
                        border:"none",cursor:"pointer",padding:0,transition:"all .25s",
                        background}}/>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
