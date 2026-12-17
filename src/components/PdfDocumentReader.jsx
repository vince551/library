import { useState } from "react";

/**
 * Uses the browser's native PDF engine instead of loading PDF.js from a
 * third-party CDN. This avoids CDN/worker failures that prevented readers
 * from opening otherwise valid, authenticated PDF files.
 */
export default function PdfDocumentReader({ url, title, initialPage = 1, onDownload }) {
  const [loaded, setLoaded] = useState(false);
  const readerUrl = Number(initialPage) > 1 ? url + "#page=" + Math.max(1, Math.floor(Number(initialPage))) : url;

  return (
    <div className="amg-native-pdf-reader" style={{display:"flex",flexDirection:"column",minHeight:0,height:"100%",background:"#eef3ef"}}>
      <div className="amg-pdf-toolbar" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",padding:"10px 14px",background:"#fff",borderBottom:"1px solid #dce8e0"}}>
        <span style={{fontSize:"12px",fontWeight:700,color:"#315b48"}}>{loaded ? "PDF ready · Use your browser's PDF controls to navigate and zoom" : "Loading your e-book…"}</span>
        <button type="button" onClick={onDownload}>Download PDF</button>
      </div>
      <div style={{position:"relative",flex:1,minHeight:"60vh",height:"70vh"}}>
        {!loaded ? <div className="amg-pdf-state" style={{position:"absolute",inset:0,display:"grid",placeItems:"center",zIndex:1,pointerEvents:"none"}}>Preparing your reading experience…</div> : null}
        <iframe
          key={url}
          src={readerUrl}
          title={"PDF reader: " + title}
          onLoad={() => setLoaded(true)}
          loading="eager"
          style={{display:"block",width:"100%",height:"100%",minHeight:"60vh",border:0,background:"#eef3ef"}}
        />
      </div>
      <footer className="amg-reader-footer">
        <span>Reading position is controlled by your browser's PDF viewer on this device.</span>
      </footer>
    </div>
  );
}
