import { useRef, useState } from "react";
import { useLibrary } from "../../store/LibraryProvider";
import { MAX_EBOOK_BYTES, MAX_IMAGE_BYTES } from "../../lib/format";
import { dateMillis, formatDate } from "../../lib/format";

const prettySize = bytes => bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / (1024 * 1024)).toFixed(1) + " MB";

export function EbooksTab({ active }) {
  const { ebooks, uploadEbook, removeEbook, resolveEbookUrl } = useLibrary();
  const formRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState("");

  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) return;
    if (file.size > MAX_EBOOK_BYTES) {
      window.alert("Choose an e-book no larger than 30 MB.");
      return;
    }
    const coverFile = form.get("cover");
    if (coverFile instanceof File && coverFile.size) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(coverFile.type) || coverFile.size > MAX_IMAGE_BYTES) {
        window.alert("Cover images must be JPEG, PNG or WebP and no larger than 5 MB.");
        return;
      }
    }
    setBusy(true);
    const ok = await uploadEbook({
      title:String(form.get("title") || "").trim(),
      author:String(form.get("author") || "").trim(),
      category:String(form.get("category") || "").trim(),
      description:String(form.get("description") || "").trim(),
      minimumAge:Number(form.get("minimumAge") || 0),
      coverFile:coverFile instanceof File && coverFile.size ? coverFile : null,
      file
    });
    setBusy(false);
    if (ok) {
      formRef.current?.reset();
      setFileName("");
    }
  };

  const remove = book => {
    if (window.confirm("Permanently remove “" + book.title + "” from the AMG Library catalogue?")) void removeEbook(book);
  };

  const open = async book => {
    const preview = window.open("about:blank", "_blank");
    const url = await resolveEbookUrl(book);
    if (url && preview) preview.location.href = url;
    else if (preview) preview.close();
  };

  return (
    <div id="ebooksTab" className={"tab-content" + (active ? " active" : "")}>
      <h3>Add an e-book</h3>
      <p className="muted">Publish PDF and EPUB reading resources for members. Files are stored privately in Supabase Storage; catalogue details remain in Neon.</p>
      <div className="notice notice-success">E-book files and optional covers are stored in the private AMG Library bucket. Secure, temporary links are generated when a reader opens a file.</div>
      <form id="ebookForm" ref={formRef} className="form-grid" onSubmit={submit}>
        <label>Book title<input name="title" required maxLength="160" placeholder="Enter the e-book title" /></label>
        <label>Author<input name="author" required maxLength="255" placeholder="Enter the author's name" /></label>
        <label>Category<input name="category" required maxLength="80" placeholder="e.g. Primary, Science, Fiction" /></label>
        <label className="full-span">Description (optional)<textarea name="description" rows="3" maxLength="500" placeholder="A short description for readers" /></label>
        <label>Minimum reader age
          <select name="minimumAge" defaultValue="0">
            <option value="0">All ages</option><option value="10">10+</option><option value="13">13+</option><option value="16">16+</option><option value="18">18+</option>
          </select>
          <small>Readers below this age will be blocked from opening or downloading the file.</small>
        </label>
        <label className="full-span ebook-file-picker">
          <span>PDF or EPUB file</span>
          <input name="file" type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" required onChange={event => setFileName(event.target.files?.[0]?.name || "")} />
          <small>{fileName ? "Selected: " + fileName : "Maximum 30 MB · PDF or EPUB"}</small>
        </label>
        <label className="full-span ebook-file-picker">
          <span>Cover image (optional)</span>
          <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
          <small>JPEG, PNG or WebP · maximum 5 MB</small>
        </label>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Uploading to library…" : "Upload e-book"}</button>
      </form>

      <div id="ebooksList" className="stack-list top-gap">
        <h3>Published e-books <span className="muted">({ebooks.length})</span></h3>
        {ebooks.length === 0 ? <p className="muted">No e-books yet. Add the first digital title above.</p> : null}
        {ebooks.map(book => (
          <article key={book.id} className="stack-item ebook-admin-item">
            <div>
              <h4>{book.title}</h4>
              {book.ebookNumber ? <p><strong>{book.ebookNumber}</strong> · Catalogue {book.catalogueNumber || "—"}</p> : null}
              <p>{(book.author || "Unknown author") + " · " + (book.category || "General") + " · " + (book.fileName || "E-book") + " · " + prettySize(book.fileSize || 0)}</p>
              <p><strong>Age restriction:</strong> {Number(book.minimumAge) > 0 ? Number(book.minimumAge) + "+" : "All ages"}</p>
              {book.description ? <p>{book.description}</p> : null}
              <small>Added {formatDate(book.createdAt)}</small>
            </div>
            <div className="book-actions">
              <button className="btn btn-sm btn-outline" type="button" onClick={() => void open(book)}>Preview file</button>
              <button className="btn btn-sm btn-danger" type="button" onClick={() => remove(book)}>Remove</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function NewsAdminTab({ active }) {
  const { announcements, events, publishNews, updatePost, deletePost, publicPosts = [] } = useLibrary();
  const formRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const posts = publicPosts.filter(post => ["announcement", "event", "moment"].includes(post.type))
    .sort((a, b) => dateMillis(b.createdAt) - dateMillis(a.createdAt));

  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const data = {
      type: String(form.get("type") || "announcement"),
      title: String(form.get("title") || "").trim(),
      body: String(form.get("body") || "").trim(),
      date: String(form.get("date") || ""),
      category: String(form.get("category") || "").trim(),
      excerpt: String(form.get("excerpt") || "").trim(),
      imageUrl: String(form.get("imageUrl") || "").trim(),
      featured: form.get("featured") === "on"
    };
    setBusy(true);
    const ok = editing ? await updatePost(editing.id, data) : await publishNews(data);
    setBusy(false);
    if (ok) { formRef.current?.reset(); setEditing(null); }
  };

  const remove = post => {
    if (!window.confirm("Permanently delete “" + post.title + "”?")) return;
    void deletePost(post.type, post.id);
  };

  const beginEdit = post => {
    setEditing(post);
    const form = formRef.current;
    if (!form) return;
    form.elements.type.value = post.type || "announcement";
    form.elements.title.value = post.title || "";
    form.elements.date.value = post.type === "event" && post.date ? String(post.date).slice(0, 10) : "";
    form.elements.body.value = post.body || "";
    form.elements.category.value = post.category || "";
    form.elements.excerpt.value = post.excerpt || "";
    form.elements.imageUrl.value = post.imageUrl || "";
    form.elements.featured.checked = Boolean(post.featured);
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div id="newsAdminTab" className={"tab-content" + (active ? " active" : "")}>
      <div className="admin-page-intro"><div><span className="eyebrow">PUBLISHING STUDIO</span><h3>{editing ? "Edit library content" : "Create a story or update"}</h3><p className="muted">Publish announcements, events and photo-led Library Moments. Use a direct HTTPS image URL for the story photograph.</p></div><span className="admin-result-count">{posts.length} published posts</span></div>
      <form id="newsForm" ref={formRef} className="form-grid" onSubmit={submit}>
        <label>Content type<select name="type" defaultValue="announcement"><option value="announcement">News / Announcement</option><option value="event">Event</option><option value="moment">Library Moment / Story</option></select></label>
        <label>Title<input name="title" required maxLength="160" placeholder="Give this story a strong headline" /></label>
        <label>Category<input name="category" maxLength="80" placeholder="e.g. Activities & Events, Awards" /></label>
        <label>Event date (optional)<input name="date" type="date" /></label>
        <label className="full-span">Short introduction<textarea name="excerpt" rows="2" maxLength="280" placeholder="A short summary shown on the story card" /></label>
        <label className="full-span">Story / message<textarea name="body" rows="5" required maxLength="3000" placeholder="Tell readers what happened and why it matters." /></label>
        <label className="full-span">Photograph URL<input name="imageUrl" type="url" placeholder="https://..." /><small>Use a public HTTPS image link. Upload support can be added through the library's private media storage.</small></label>
        <label className="full-span"><span><input name="featured" type="checkbox" /> Feature this story</span></label>
        <div className="full-span book-actions"><button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Publish content"}</button>{editing ? <button className="btn btn-outline" type="button" onClick={() => { setEditing(null); formRef.current?.reset(); }}>Cancel edit</button> : null}</div>
      </form>
      <div id="adminNewsList" className="stack-list top-gap">
        {posts.map(post => (
          <article key={post.id} className="stack-item">
            <div>{post.imageUrl ? <img src={post.imageUrl} alt="" loading="lazy" style={{width:"100%",maxWidth:"180px",aspectRatio:"16/9",objectFit:"cover",borderRadius:"10px"}} /> : null}<h4>{post.title}</h4><p>{post.type === "moment" ? "Library Moment" : post.type === "event" ? "Event" : "Announcement"} · {post.category || "General"}{post.featured ? " · Featured" : ""}{post.date ? " · " + formatDate(post.date) : ""}</p><p>{post.excerpt || post.body}</p></div>
            <div className="book-actions"><button className="btn btn-sm btn-outline" type="button" onClick={() => beginEdit(post)}>Edit</button><button className="btn btn-sm btn-danger" type="button" onClick={() => remove(post)}>Delete</button></div>
          </article>
        ))}
        {!posts.length ? <p className="muted">No published content yet.</p> : null}
      </div>
    </div>
  );
}
