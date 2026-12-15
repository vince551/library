import { useEffect, useRef, useState } from "react";
import "../styles/library-moments.css";

const PHOTOS = [
  { src: "https://raw.githubusercontent.com/vince551/library/main/images/activity.jpg.jpeg", title: "Learning in action", category: "Activities & Events", alt: "Learners taking part in a library activity" },
  { src: "https://raw.githubusercontent.com/vince551/library/main/images/activity1.jpg.jpeg", title: "Shared learning", category: "Activities & Events", alt: "Learners participating in a shared learning activity" },
  { src: "https://raw.githubusercontent.com/vince551/library/main/images/award1.jpg.jpeg", title: "Celebrating achievement", category: "Awards & Achievements", alt: "AMG Library achievement and recognition moment" },
  { src: "https://raw.githubusercontent.com/vince551/library/main/images/award2.jpg.jpeg", title: "Recognising progress", category: "Awards & Achievements", alt: "AMG Library award and recognition photograph" },
  { src: "https://raw.githubusercontent.com/vince551/library/main/images/award3.jpg.jpeg", title: "Inspiring excellence", category: "Awards & Achievements", alt: "AMG Library celebration of achievement" },
];

const FILTERS = ["All moments", "Activities & Events", "Awards & Achievements"];

export function GallerySection({ active }) {
  const [filter, setFilter] = useState("All moments");
  const [selected, setSelected] = useState(null);
  const closeButtonRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const visiblePhotos = filter === "All moments" ? PHOTOS : PHOTOS.filter(photo => photo.category === filter);

  useEffect(() => {
    if (!selected) return undefined;
    lastFocusedRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = event => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSelected(null);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setSelected(current => {
          const index = visiblePhotos.findIndex(photo => photo.src === current?.src);
          return visiblePhotos[(index + 1) % visiblePhotos.length];
        });
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSelected(current => {
          const index = visiblePhotos.findIndex(photo => photo.src === current?.src);
          return visiblePhotos[(index - 1 + visiblePhotos.length) % visiblePhotos.length];
        });
      }
      if (event.key === "Tab") {
        const controls = Array.from(document.querySelectorAll(".moment-lightbox button:not([disabled])"));
        if (!controls.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === "function") {
        lastFocusedRef.current.focus();
      }
    };
  }, [selected, visiblePhotos]);

  const move = direction => {
    const index = visiblePhotos.findIndex(photo => photo.src === selected?.src);
    setSelected(visiblePhotos[(index + direction + visiblePhotos.length) % visiblePhotos.length]);
  };

  return (
    <section id="momentsSection" className={"section library-moments-page" + (active ? " active" : "")}>
      <header className="moments-header">
        <p className="eyebrow">LIFE AT AMG LIBRARY</p>
        <h2>Library Moments</h2>
        <p>Real moments of learning, participation and achievement from our library community.</p>
      </header>

      <div className="moments-filters" role="group" aria-label="Filter library photographs">
        {FILTERS.map(item => (
          <button key={item} type="button" className={"moments-filter" + (filter === item ? " active" : "")} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
        ))}
      </div>

      <div className="moments-grid">
        {visiblePhotos.map(photo => (
          <button className="moment-card" type="button" key={photo.src} onClick={() => setSelected(photo)} aria-label={"View " + photo.title}>
            <img src={photo.src} alt={photo.alt} loading="lazy" />
            <span className="moment-card-caption"><small>{photo.category}</small><strong>{photo.title}</strong><span aria-hidden="true">↗</span></span>
          </button>
        ))}
      </div>

      {selected ? (
        <div className="moment-lightbox" role="dialog" aria-modal="true" aria-label={selected.title} onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
          <button ref={closeButtonRef} className="moment-close" type="button" onClick={() => setSelected(null)} aria-label="Close image viewer">×</button>
          <button className="moment-arrow moment-prev" type="button" onClick={() => move(-1)} aria-label="Previous image">‹</button>
          <figure>
            <img src={selected.src} alt={selected.alt} />
            <figcaption><small>{selected.category}</small><strong>{selected.title}</strong></figcaption>
          </figure>
          <button className="moment-arrow moment-next" type="button" onClick={() => move(1)} aria-label="Next image">›</button>
        </div>
      ) : null}
    </section>
  );
}
