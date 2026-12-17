import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../store/AuthProvider";
import { useLibrary } from "../store/LibraryProvider";
import { BOOK_CATEGORIES } from "../lib/format";
import { useToast } from "../store/ToastProvider";
import NativePdfDocumentReader from "./PdfDocumentReader.jsx";

const starKey = uid => "amg_starred_" + (uid || "guest");
function readStars(uid) {
  try { return JSON.parse(localStorage.getItem(starKey(uid)) || "[]"); }
  catch (_) { return []; }
}
const formatSize = bytes => {
  if (!bytes) return "Digital resource";
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};


function PdfDocumentReader({ url, title, initialPage = 1, onProgress, onDownload }) {
  const canvasRef = useRef(null);
  const onProgressRef = useRef(onProgress);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  const [pdf, setPdf] = useState(null);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.15);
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
          setError("This PDF could not be opened in the reading view. Check your connection and try again.");
          setLoading(false);
        }
      }
    };
    void loadPdf();
    return () => {
      cancelled = true;
      if (loadedDocument) void loadedDocument.destroy();
    };
  }, [url]);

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
        if (!cancelled) onProgressRef.current?.(page, totalPages);
      } catch (err) {
        if (!cancelled && err?.name !== "RenderingCancelledException") setError("The selected page could not be rendered.");
      }
    };
    void renderPage();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdf, page, scale, totalPages]);

  return (
    <>
      <div className="amg-pdf-toolbar">
        <div className="amg-pdf-page-controls">
          <button type="button" disabled={!pdf || page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))}>Previous</button>
          <label>Page <input aria-label="Current PDF page" type="number" min="1" max={totalPages || 1} value={page} disabled={!pdf} onChange={event => setPage(Math.min(totalPages || 1, Math.max(1, Number(event.target.value) || 1)))} /> of {totalPages || "—"}</label>
          <button type="button" disabled={!pdf || page >= totalPages} onClick={() => setPage(value => Math.min(totalPages, value + 1))}>Next</button>
        </div>
        <div className="amg-pdf-zoom-controls">
          <button type="button" disabled={!pdf || scale <= .75} onClick={() => setScale(value => Math.max(.75, +(value - .15).toFixed(2)))}>−</button>
          <span>{Math.round(scale * 100)}%</span>
          <button type="button" disabled={!pdf || scale >= 2} onClick={() => setScale(value => Math.min(2, +(value + .15).toFixed(2)))}>+</button>
        </div>
      </div>
      <div className="amg-reader-frame-wrap amg-pdf-canvas-wrap">
        {loading ? <div className="amg-pdf-state">Preparing your reading experience…</div> : null}
        {error ? <div className="amg-pdf-state amg-pdf-error" role="alert">{error}</div> : null}
        <canvas ref={canvasRef} className="amg-pdf-canvas" aria-label={"Page " + page + " of " + title} />
      </div>
      <footer className="amg-reader-footer">
        <span>{pdf ? "Reading progress saved automatically · " + Math.round((page / totalPages) * 100) + "% complete" : "Your last page will be saved as you read."}</span>
        <button type="button" onClick={onDownload}>Download PDF</button>
      </footer>
    </>
  );
}

export function LibShelf({ active, onOpenAuth }) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const { books, ebooks, requestBook, resolveEbookUrl, downloadEbook, recordRecentRead, getReadingProgress, saveReadingProgress } = useLibrary();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [format, setFormat] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [stars, setStars] = useState(() => readStars(user?.uid));
  const [selected, setSelected] = useState(null);
  const [reader, setReader] = useState(null);
  const [requestingBookId, setRequestingBookId] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const detailCloseRef = useRef(null);
  const lastDetailFocusRef = useRef(null);
  const previousPageRef = useRef(1);

  useEffect(() => setPage(1), [search, category, format, sortBy]);
  useEffect(() => setStars(readStars(user?.uid)), [user?.uid]);

  useEffect(() => {
    if (!selected) return undefined;
    lastDetailFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    detailCloseRef.current?.focus();
    const onKeyDown = event => {
      if (event.key === "Escape") { event.preventDefault(); setSelected(null); }
      if (event.key === "Tab") {
        const dialog = document.querySelector(".catalogue-detail-modal");
        const controls = dialog ? Array.from(dialog.querySelectorAll("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"])")) : [];
        if (!controls.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (lastDetailFocusRef.current?.isConnected) lastDetailFocusRef.current.focus();
    };
  }, [selected]);

  useEffect(() => {
    if (!reader) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = event => { if (event.key === "Escape") closeReader(); };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [reader]);

  useEffect(() => () => {
    if (reader?.url) URL.revokeObjectURL(reader.url);
  }, [reader?.url]);

  const closeReader = () => {
    if (reader?.url) URL.revokeObjectURL(reader.url);
    setReader(null);
  };

  useEffect(() => {
    if (!active) {
      setSelected(null);
      if (reader) closeReader();
    }
  }, [active, reader]);

  const toggleStar = id => setStars(current => {
    const next = current.includes(id) ? current.filter(value => value !== id) : [...current, id];
    try { localStorage.setItem(starKey(user?.uid), JSON.stringify(next)); } catch (_) {}
    return next;
  });

  const items = useMemo(() => [
    ...books.map(book => ({ ...book, catalogueType:"physical", formatLabel:"Physical book" })),
    ...ebooks.map(book => ({ ...book, catalogueType:"ebook", formatLabel:"E-book" }))
  ], [books, ebooks]);

  const categoryOptions = useMemo(() => [...new Set([...BOOK_CATEGORIES, ...items.map(item => item.category).filter(Boolean)])], [items]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = items.filter(item => {
      const text = [item.title, item.author, item.category, item.description, item.isbn].join(" ").toLowerCase();
      const matchesSearch = !needle || text.includes(needle);
      const matchesCategory = category === "All" || category === "Starred" || item.category === category;
      const matchesStar = category !== "Starred" || stars.includes(item.id);
      const matchesFormat = format === "All" || item.catalogueType === format;
      return matchesSearch && matchesCategory && matchesStar && matchesFormat;
    });
    if (sortBy === "title") filtered.sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
    if (sortBy === "author") filtered.sort((a, b) => String(a.author || "").localeCompare(String(b.author || "")));
    if (sortBy === "available") filtered.sort((a, b) => Number(b.available || 0) - Number(a.available || 0));
    return filtered;
  }, [items, search, category, stars, format, sortBy]);

  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const firstItem = visible.length ? (currentPage - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(currentPage * pageSize, visible.length);

  const isEpub = book => String(book?.fileType || "").toLowerCase().includes("epub") || /\\.epub$/i.test(book?.fileName || "");

  const openEbook = async book => {
    if (!user) { onOpenAuth?.("login"); return; }
    if (isEpub(book)) {
      const downloaded = await downloadEbook(book);
      if (downloaded) recordRecentRead(book);
      return;
    }
    const url = await resolveEbookUrl(book);
    if (url) {
      recordRecentRead(book);
      const progress = getReadingProgress(book.id);
      setSelected(null);
      setReader({ book, url, initialPage: progress?.pageNumber || 1 });
    }
  };

  useEffect(() => {
    const resumeReading = event => {
      const book = items.find(item => String(item.id) === String(event.detail?.id));
      if (book) void openEbook(book);
    };
    window.addEventListener("amg:resume-reading", resumeReading);
    return () => window.removeEventListener("amg:resume-reading", resumeReading);
  }, [items, user, profile]);

  const requestPhysical = async book => {
    if (!user) { onOpenAuth?.("login"); return; }
    if (user.role !== "member") {
      showToast("Sign in with your learner account to request physical books.", "error");
      return;
    }
    if (!(profile?.isApproved ?? profile?.is_approved)) {
      const rejected = String(profile?.membershipStatus || profile?.membership_status || "").toLowerCase() === "rejected";
      showToast(
        rejected
          ? "Your membership application needs attention. Please contact the librarian before requesting a physical book."
          : "Your membership is awaiting librarian approval. You can browse digital resources while you wait.",
        "error"
      );
      return;
    }
    if (requestingBookId) return;
    setRequestingBookId(String(book.id));
    try {
      await requestBook(book.id);
    } finally {
      setRequestingBookId("");
    }
  };

  return (
    <section id="libShelfSection" className={"section" + (active ? " active" : "") + (user?.role === "member" ? " amg-learner-catalogue" : "")}>
      <div className="section-header catalogue-heading">
        <p className="eyebrow">AMG LIBRARY CATALOGUE</p>
        <h2>Find Your Next Read</h2>
        <p>Explore physical books and digital reading resources curated by the AMG Library team.</p>
        <div className="catalogue-summary" aria-live="polite">
          <span><strong>{books.length}</strong> physical titles</span>
          <span><strong>{ebooks.length}</strong> e-books</span>
          <span><strong>{items.length}</strong> resources</span>
          {user?.role === "member" ? <span><strong>{stars.length}</strong> saved favourites</span> : null}
        </div>
      </div>

      <div className="catalogue-toolbar">
        <label className="catalogue-search">
          <span className="sr-only">Search the catalogue</span>
          <span aria-hidden="true">⌕</span>
          <input id="searchInput" type="search" placeholder="Search title, author, ISBN or topic…" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <label className="catalogue-filter">
          <span className="sr-only">Filter by category</span>
          <select id="categoryFilter" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="All">All categories</option>
            <option value="Starred">Saved favourites</option>
            {categoryOptions.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="catalogue-filter catalogue-sort">
          <span className="sr-only">Sort catalogue results</span>
          <select id="catalogueSort" value={sortBy} onChange={event => setSortBy(event.target.value)}>
            <option value="featured">Featured order</option>
            <option value="title">Title: A–Z</option>
            <option value="author">Author: A–Z</option>
            <option value="available">Most available</option>
          </select>
        </label>
        {user?.role === "member" ? <button className={"catalogue-favourites-toggle" + (category === "Starred" ? " active" : "")} type="button" aria-pressed={category === "Starred"} onClick={() => setCategory(value => value === "Starred" ? "All" : "Starred")}>☆ Saved ({stars.length})</button> : null}
        <div className="catalogue-format-filter" role="group" aria-label="Filter by format">
          {[["All", "All resources"], ["physical", "Print books"], ["ebook", "E-books"]].map(([value, label]) => (
            <button key={value} type="button" className={format === value ? "active" : ""} aria-pressed={format === value} onClick={() => setFormat(value)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="catalogue-results-line">
        <span>{visible.length} {visible.length === 1 ? "resource" : "resources"} found</span>
        {(search || category !== "All" || format !== "All" || sortBy !== "featured") ? (
          <button type="button" onClick={() => { setSearch(""); setCategory("All"); setFormat("All"); setSortBy("featured"); }}>Clear filters</button>
        ) : <span>Updated by the librarian</span>}
      </div>

      <div id="bookGrid" className="book-grid catalogue-grid">
        {visible.length === 0 ? (
          <div className="catalogue-empty">
            <span className="catalogue-empty-mark" aria-hidden="true">AMG</span>
            <h3>{items.length ? "No matching resources" : "Your next read is on its way"}</h3>
            <p>{items.length ? "Try another title, author, category or format." : "The librarian has not published any books or e-books yet. Once resources are added to the catalogue, they will appear here."}</p>
            {(search || category !== "All" || format !== "All") ? <button className="btn btn-outline" type="button" onClick={() => { setSearch(""); setCategory("All"); setFormat("All"); setSortBy("featured"); }}>Reset filters</button> : null}
          </div>
        ) : pageItems.map(item => {
          const isEbook = item.catalogueType === "ebook";
          const available = Math.max(0, Number(item.available || 0));
          const stockState = isEbook ? "digital" : available < 1 ? "unavailable" : available <= 2 ? "limited" : "available";
          const stockLabel = isEbook ? "Ready to read" : available < 1 ? "Currently unavailable" : available <= 2 ? "Limited copies" : "Available now";
          const starred = stars.includes(item.id);
          const approved = Boolean(profile?.isApproved ?? profile?.is_approved);
          return (
            <article key={item.id} className={"book-card catalogue-card" + (isEbook ? " is-ebook" : "")}>
              <div className="book-cover catalogue-cover">
                {item.coverUrl ? <img src={item.coverUrl} alt={"Cover of " + item.title} loading="lazy" /> : (
                  <span className="catalogue-cover-placeholder"><b>{isEbook ? "E-BOOK" : "AMG"}</b><small>{(item.title || "Library resource").slice(0, 42)}</small></span>
                )}
                <span className="catalogue-format-badge">{isEbook ? "DIGITAL" : "PRINT"}</span>
                {isEbook && Number(item.minimumAge) > 0 ? <span className="catalogue-format-badge" style={{ top: "2.6rem", right: ".65rem" }}>{Number(item.minimumAge)}+</span> : null}
                <button className="star-btn" type="button" aria-label={starred ? "Remove favourite" : "Save to favourites"} aria-pressed={starred} onClick={() => toggleStar(item.id)}>{starred ? "★" : "☆"}</button>
              </div>
              <div className="book-details">
                <span className="book-category">{item.category || "General reading"}{isEbook && Number(item.minimumAge) > 0 ? " · " + Number(item.minimumAge) + "+" : ""}</span>
                <h3 className="book-title">{item.title}</h3>
                <p className="book-author">{isEbook ? "Digital edition" : "by " + (item.author || "Unknown author")}</p>
                <p className="book-description">{item.description || (isEbook ? "A digital reading resource from AMG Library." : "A physical title in the AMG Library collection.")}</p>
                <div className="catalogue-card-meta">
                  <span className={"catalogue-availability is-" + stockState}><i aria-hidden="true" />{stockLabel}</span>
                  <p className="book-stock">{isEbook ? "PDF / EPUB · " + formatSize(item.fileSize) : available + " of " + Number(item.quantity || 0) + " copies available"}</p>
                </div>
                <div className="book-actions">
                  <button className="btn btn-primary" type="button" onClick={() => setSelected(item)}>Details</button>
                  {isEbook ? (
                    <button className="btn btn-outline" type="button" onClick={() => void openEbook(item)}>{user ? (isEpub(item) ? "Download EPUB" : "Read PDF") : "Sign in to read"}</button>
                  ) : (
                    <button className="btn btn-outline" type="button" disabled={available < 1 || (user && !approved) || Boolean(requestingBookId)} title={!user ? "Sign in to request this book" : !approved ? "Await librarian approval" : available < 1 ? "No copies currently available" : "Request this book"} onClick={() => void requestPhysical(item)}>{requestingBookId === String(item.id) ? "Submitting…" : "Request book"}</button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {visible.length > 0 ? (
        <nav className="catalogue-pagination" aria-label="Catalogue pages" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: ".8rem", flexWrap: "wrap", margin: "2rem 0" }}>
          <button className="btn btn-outline" type="button" disabled={currentPage <= 1} onClick={() => setPage(value => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite">Showing {firstItem}–{lastItem} of {visible.length} resources · Page {currentPage} of {pageCount}</span>
          <button className="btn btn-outline" type="button" disabled={currentPage >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))}>Next</button>
        </nav>
      ) : null}

      {selected ? (
        <div className="catalogue-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section className="catalogue-detail-modal" role="dialog" aria-modal="true" aria-labelledby="catalogueDetailTitle">
            <button ref={detailCloseRef} className="catalogue-modal-close" type="button" aria-label="Close details" onClick={() => setSelected(null)}>×</button>
            <div className="catalogue-detail-layout">
              <div className="catalogue-detail-cover">
                {selected.coverUrl ? <img src={selected.coverUrl} alt={"Cover of " + selected.title} /> : (
                  <div className="catalogue-detail-cover-placeholder"><span>{selected.catalogueType === "ebook" ? "DIGITAL EDITION" : "AMG LIBRARY"}</span><strong>{selected.title}</strong></div>
                )}
                <span className="catalogue-detail-format">{selected.catalogueType === "ebook" ? "E-BOOK" : "PRINT BOOK"}</span>
              </div>
              <div className="catalogue-detail-content">
                <p className="eyebrow">{selected.catalogueType === "ebook" ? "DIGITAL RESOURCE" : "PHYSICAL COLLECTION"}</p>
                <h2 id="catalogueDetailTitle">{selected.title}</h2>
                <p className="catalogue-detail-author">{selected.author ? "by " + selected.author : selected.fileName || "AMG Library resource"}</p>
                <p className="catalogue-detail-description">{selected.description || "A resource selected for the AMG Library community."}</p>
                {selected.catalogueType === "ebook" ? (
                  <div className="catalogue-detail-status is-digital"><span className="catalogue-status-dot" />Available as a digital resource</div>
                ) : (
                  <div className={"catalogue-detail-status " + (Number(selected.available) < 1 ? "is-unavailable" : Number(selected.available) <= 2 ? "is-limited" : "is-available")}>
                    <span className="catalogue-status-dot" />
                    {Number(selected.available) < 1 ? "Currently unavailable" : Number(selected.available) <= 2 ? "Limited copies available" : "Available to request"}
                  </div>
                )}
              </div>
            </div>
            <dl className="catalogue-detail-facts">
              <div><dt>Category</dt><dd>{selected.category || "General reading"}</dd></div>
              <div><dt>Format</dt><dd>{selected.catalogueType === "ebook" ? "Digital · " + (isEpub(selected) ? "EPUB" : "PDF") : "Physical book"}</dd></div>
              {selected.isbn ? <div><dt>ISBN</dt><dd>{selected.isbn}</dd></div> : null}
              {selected.catalogueType === "ebook" ? (
                <>
                  <div><dt>Age guidance</dt><dd>{Number(selected.minimumAge) > 0 ? Number(selected.minimumAge) + "+ years" : "No minimum age specified"}</dd></div>
                  <div><dt>File size</dt><dd>{formatSize(selected.fileSize)}</dd></div>
                </>
              ) : (
                <>
                  <div><dt>Copies available</dt><dd>{Math.max(0, Number(selected.available || 0))} of {Number(selected.quantity || 0)}</dd></div>
                  <div><dt>Availability</dt><dd>{Number(selected.available) > 0 ? "Request subject to approval" : "Wait until a copy is returned"}</dd></div>
                </>
              )}
            </dl>
            {selected.catalogueType === "physical" ? (
              <p className="catalogue-detail-guidance">
                {!user ? "Sign in with your learner or member account to request this book." : !(profile?.isApproved ?? profile?.is_approved) ? "Your account is awaiting librarian approval. You can request physical books after your membership is approved." : Number(selected.available) < 1 ? "There are no copies available right now. Please check again later." : "Submit a request and the librarian will confirm collection details."}
              </p>
            ) : (
              <p className="catalogue-detail-guidance">
                {Number(selected.minimumAge) > 0 ? "Age guidance: this resource is intended for readers aged " + Number(selected.minimumAge) + " and above. " : ""}
                {user ? "Open the resource to continue reading." : "Sign in to access this digital resource."}
              </p>
            )}
            <div className="book-actions catalogue-detail-actions">
              {selected.catalogueType === "ebook" ? (
                <button className="btn btn-primary" type="button" onClick={() => void openEbook(selected)}>{user ? (isEpub(selected) ? "Download EPUB" : "Read PDF") : "Sign in to read"}</button>
              ) : (
                <button className="btn btn-primary" type="button" disabled={(user && !(profile?.isApproved ?? profile?.is_approved)) || Number(selected.available) < 1 || Boolean(requestingBookId)} onClick={() => void requestPhysical(selected)}>{requestingBookId === String(selected.id) ? "Submitting…" : !user ? "Sign in to request" : "Request book"}</button>
              )}
              <button className="btn btn-outline" type="button" onClick={() => setSelected(null)}>Close details</button>
            </div>
          </section>
        </div>
      ) : null}

      {reader ? (
        <div className="amg-reader-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) closeReader(); }}>
          <section className="amg-reader-dialog" role="dialog" aria-modal="true" aria-labelledby="amgReaderTitle">
            <header className="amg-reader-header">
              <div className="amg-reader-book-heading">
                <span>AMG LIBRARY · NOW READING</span>
                <h2 id="amgReaderTitle">{reader.book.title}</h2>
                <p>{reader.book.author || "Digital reading resource"}</p>
              </div>
              <div className="amg-reader-controls">
                <a href={reader.url} target="_blank" rel="noreferrer">Open separately</a>
                <button type="button" className="amg-reader-close" aria-label="Close reader" onClick={closeReader}>×</button>
              </div>
            </header>
            <NativePdfDocumentReader
              key={String(reader.book.id)}
              url={reader.url}
              title={reader.book.title}
              initialPage={reader.initialPage}
              onDownload={() => void downloadEbook(reader.book)}
            />
          </section>
        </div>
      ) : null}
    </section>
  );
}
