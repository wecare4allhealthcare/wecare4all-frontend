import { useState } from "react";

/* Hospital video card shared by HospitalProfile.jsx and
   OurHospitals.jsx. Defaults match HospitalProfile; OurHospitals passes
   its own sizing, translated fallback title and no error fallback. */
export default function VideoCard({
  item,
  label,
  height = "180px",
  playSize = "56px",
  playFontSize = "24px",
  labelFontSize = "10px",
  labelGap = "3px",
  titleFontSize = "13px",
  fallbackTitle = "Video",
  showErrorFallback = true,
}) {
  const [playing, setPlaying]     = useState(false);
  const [loadError, setLoadError] = useState(false);
  const url = item?.url || item;
  const onError = showErrorFallback ? ()=>setLoadError(true) : undefined;
  return (
    <div style={{borderRadius:"12px",overflow:"hidden",border:"1px solid var(--wc-border)",
      background:"#fff",boxShadow:"0 2px 10px rgba(18,59,74,.06)"}}>
      <div style={{position:"relative",height,background:"var(--wc-navy)"}}>
        {loadError ? (
          <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",
            alignItems:"center",justifyContent:"center",gap:"10px",padding:"12px",textAlign:"center"}}>
            <span style={{fontSize:"28px"}}>🎬</span>
            <a href={url} target="_blank" rel="noopener noreferrer"
              style={{color:"var(--wc-green-pale)",fontSize:"13px",fontWeight:"600",textDecoration:"underline"}}>
              Click to view video →
            </a>
          </div>
        ) : !playing ? (
          <>
            <video src={url} style={{width:"100%",height:"100%",objectFit:"cover",opacity:.7}}
              onError={onError}/>
            <button onClick={()=>setPlaying(true)}
              style={{position:"absolute",inset:0,background:"transparent",border:"none",
                cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <div style={{width:playSize,height:playSize,borderRadius:"50%",
                background:"rgba(255,255,255,.92)",display:"flex",
                alignItems:"center",justifyContent:"center",
                boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>
                <span style={{fontSize:playFontSize,marginLeft:"4px"}}>▶</span>
              </div>
            </button>
          </>
        ) : (
          <video src={url} controls autoPlay
            style={{width:"100%",height:"100%",objectFit:"cover"}}
            onError={onError}/>
        )}
      </div>
      <div style={{padding:"10px 14px"}}>
        {label && <span style={{fontSize:labelFontSize,fontWeight:"700",color:"#7c3aed",
          textTransform:"uppercase",letterSpacing:"1px",display:"block",marginBottom:labelGap}}>{label}</span>}
        <p style={{margin:0,fontSize:titleFontSize,fontWeight:"600",color:"var(--wc-navy)",
          whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
          {item?.title || fallbackTitle}
        </p>
      </div>
    </div>
  );
}
