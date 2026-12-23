import { useEffect, useRef, useState } from "react";

/**
 * Render PDFs with PDF.js rather than Chrome's native PDF iframe.
 * Android Chrome often displays a download/open hand-off inside iframes
 * instead of rendering the document inline.
 */
export default function PdfDocumentReader({ url, title, initialPage = 1, onDownload }) {
  const canvasRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let loadedDocument;
    const loadPdf = async () => {
      try {
        const pdfjs = await import(/* @vite-ignore */ "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
        loadedDocument = await pdfjs.getDocument({ url }).promise;
        if (cancelled) { await loadedDocument.destroy(); return; }
        setPdf(loadedDocument);
        setTotalPages(loadedDocument.numPages);
        setPage(Math.min(Math.max(1, Number(initialPage) || 1), loadedDocument.numPages));
        setLoading(false);
      } catch (_) {
        if (!cancelled) {
          setError("We couldn't display this PDF in the reader. Check your connection, or use Download PDF.");
          setLoading(false);
        }
      }
    };
    void loadPdf();
    return () => {
      cancelled = true;
      if (loadedDocument) void loadedDocument.destroy();
    };
  }, [url, initialPage]);

  useEffect(() => {
    if (!pdf || !canvasRef.current) return undefined;
    let cancelled = false;
    let renderTask;
    const renderPage = async () => {
      try {
        const pdfPage = await pdf.getPage(page);
        if (cancelled) return;
        const viewport = pdfPage.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        renderTask = pdfPage.render({ canvasContext: context, viewport });
        await renderTask.promise;
      } catch (err) {
        if (!cancelled && err?.name !== "RenderingCancelledException") setError("This page could not be displayed. Please try another page.");
      }
    };
    void renderPage();
    return () => { cancelled = true; renderTask?.cancel(); };
  }, [pdf, page, scale]);

  return (
    <div className="amg-native-pdf-reader" style={{display:"flex",flexDirection:"column",minHeight:0,height:"100%",background:"#eef3ef"}}>
      <div className="amg-pdf-toolbar">
        <div className="amg-pdf-page-controls">
          <button type="button" disabled={!pdf || page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))}>Previous</button>
          <label>Page <input aria-label="Current PDF page" type="number" min="1" max={totalPages || 1} value={page} disabled={!pdf} onChange={event => setPage(Math.min(totalPages || 1, Math.max(1, Number(event.target.value) || 1)))} /> of {totalPages || "—"}</label>
          <button type="button" disabled={!pdf || page >= totalPages} onClick={() => setPage(value => Math.min(totalPages, value + 1))}>Next</button>
        </div>
        <div className="amg-pdf-zoom-controls">
          <button type="button" disabled={!pdf || scale <= .7} onClick={() => setScale(value => Math.max(.7, +(value - .15).toFixed(2)))}>−</button>
          <span>{Math.round(scale * 100)}%</span>
          <button type="button" disabled={!pdf || scale >= 2} onClick={() => setScale(value => Math.min(2, +(value + .15).toFixed(2)))}>+</button>
          <button type="button" onClick={onDownload}>Download</button>
        </div>
      </div>
      <div className="amg-reader-frame-wrap amg-pdf-canvas-wrap">
        {loading ? <div className="amg-pdf-state" role="status">Loading {title}…</div> : null}
        {error ? <div className="amg-pdf-state amg-pdf-error" role="alert">{error}</div> : null}
        <canvas ref={canvasRef} className="amg-pdf-canvas" aria-label={"Page " + page + " of " + title} />
      </div>
      <footer className="amg-reader-footer">
        <span>{pdf ? "Page " + page + " of " + totalPages : "Your book is being prepared for reading."}</span>
        <button type="button" onClick={onDownload}>Download PDF</button>
      </footer>
    </div>
  );
}
