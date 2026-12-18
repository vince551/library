import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/library-moments.css";

const MOMENTS = [
  {
    id: "learning-in-action",
    src: "https://raw.githubusercontent.com/vince551/library/main/images/activity.jpg.jpeg",
    category: "Activities & Events",
    label: "THE LEARNING JOURNEY",
    title: "A place where curiosity comes alive.",
    cardTitle: "Learning in action",
    story: "A library is more than shelves and study tables. It is a welcoming space to ask questions, explore new ideas and turn curiosity into confidence. These moments celebrate the energy learners bring into their learning journey.",
    alt: "Learners taking part in a library activity",
    number: "01"
  },
  {
    id: "shared-learning",
    src: "https://raw.githubusercontent.com/vince551/library/main/images/activity1.jpg.jpeg",
    category: "Activities & Events",
    label: "BETTER TOGETHER",
    title: "Knowledge grows when we share it.",
    cardTitle: "Shared learning",
    story: "Every conversation can introduce a new perspective. Shared learning gives learners room to exchange ideas, support one another and discover that progress is even more rewarding when it is experienced together.",
    alt: "Learners participating in a shared learning activity",
    number: "02"
  },
  {
    id: "celebrating-achievement",
    src: "https://raw.githubusercontent.com/vince551/library/main/images/award1.jpg.jpeg",
    category: "Awards & Achievements",
    label: "MILESTONES THAT MATTER",
    title: "Every achievement has a story behind it.",
    cardTitle: "Celebrating achievement",
    story: "Behind every milestone are effort, patience and the decision to keep going. We celebrate the dedication that makes progress possible and the confidence that grows when hard work is recognised.",
    alt: "AMG Library achievement and recognition moment",
    number: "03"
  },
  {
    id: "recognising-progress",
    src: "https://raw.githubusercontent.com/vince551/library/main/images/award2.jpg.jpeg",
    category: "Awards & Achievements",
    label: "PROGRESS IN FOCUS",
    title: "Big futures are built one step at a time.",
    cardTitle: "Recognising progress",
    story: "Not every victory looks the same. Some begin with a new skill, a completed challenge or the courage to try again. Each step forward deserves encouragement and a moment to be remembered.",
    alt: "AMG Library award and recognition photograph",
    number: "04"
  },
  {
    id: "inspiring-excellence",
    src: "https://raw.githubusercontent.com/vince551/library/main/images/award3.jpg.jpeg",
    category: "Awards & Achievements",
    label: "A CULTURE OF POSSIBILITY",
    title: "Today’s effort shapes tomorrow’s possibilities.",
    cardTitle: "Inspiring excellence",
    story: "We believe every learner has room to grow. By celebrating commitment, creativity and the pursuit of knowledge, AMG Library keeps the focus on what learners can become.",
    alt: "AMG Library celebration of achievement",
    number: "05"
  }
];

const FILTERS = ["All moments", "Activities & Events", "Awards & Achievements"];

export function GallerySection({ active, posts = [] }) {
  const publishedMoments = useMemo(() => posts.filter(post => post.type === "moment").map((post, index) => ({
    id: post.id, src: post.imageUrl || MOMENTS[index % MOMENTS.length].src, category: post.category || "Library Moments",
    label: post.featured ? "FEATURED LIBRARY STORY" : "FROM THE AMG COMMUNITY",
    title: post.title, cardTitle: post.title, story: post.body, excerpt: post.excerpt || "",
    alt: post.title, number: String(index + 1).padStart(2, "0"), featured: post.featured
  })), [posts]);
  const [filter, setFilter] = useState("All moments");
  const [selected, setSelected] = useState(null);
  const closeButtonRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const allMoments = publishedMoments.length ? publishedMoments : MOMENTS;
  const visibleMoments = useMemo(
    () => filter === "All moments" ? allMoments : allMoments.filter(moment => moment.category === filter),
    [filter, allMoments]
  );
  const featured = publishedMoments.find(moment => moment.featured && moment.src) || allMoments.find(moment => moment.src) || MOMENTS[0];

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
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        setSelected(current => {
          const index = visibleMoments.findIndex(moment => moment.id === current?.id);
          const direction = event.key === "ArrowRight" ? 1 : -1;
          return visibleMoments[(index + direction + visibleMoments.length) % visibleMoments.length];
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
  }, [selected, visibleMoments]);

  const move = direction => {
    const index = visibleMoments.findIndex(moment => moment.id === selected?.id);
    setSelected(visibleMoments[(index + direction + visibleMoments.length) % visibleMoments.length]);
  };

  return (
    <section id="momentsSection" className={"section library-moments-page" + (active ? " active" : "")}>
      <header className="moments-intro">
        <div className="moments-intro-copy">
          <span className="moments-kicker"><span /> LIFE AT AMG LIBRARY</span>
          <h2>Stories beyond<br /><em>the shelves.</em></h2>
          <p>Every photograph holds a little piece of our story. Explore the people, progress and shared experiences that make our library community special.</p>
          <div className="moments-intro-meta"><span>REAL PEOPLE</span><i /> <span>SHARED EXPERIENCES</span><i /> <span>GROWING TOGETHER</span></div>
        </div>
        <div className="moments-intro-art" aria-label="Featured AMG Library moment">
          <img src={featured.src} alt={featured.alt} loading="lazy" decoding="async" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/images/library.jpg.jpeg"; }} />
          <div className="moments-art-shade" />
          <div className="moments-art-caption">
            <span>THE AMG STORYBOOK · 001</span>
            <strong>Where every learner<br />has room to grow.</strong>
          </div>
          <span className="moments-art-stamp">AMG<br />MOMENTS</span>
        </div>
        <div className="moments-intro-bottom">
          <span>MORE THAN A LIBRARY. A COMMUNITY IN MOTION.</span>
          <span>SCROLL TO EXPLORE ↓</span>
        </div>
      </header>

      <div className="moments-section-heading">
        <div><span className="moments-overline">A COLLECTION OF REAL EXPERIENCES</span><h3>Moments that make us.</h3></div>
        <p>Small details. Meaningful milestones. Stories worth keeping.</p>
      </div>

      <div className="moments-toolbar">
        <div className="moments-filters" role="group" aria-label="Filter library moments">
          {FILTERS.map(item => (
            <button key={item} type="button" className={"moments-filter" + (filter === item ? " active" : "")} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
          ))}
        </div>
        <span className="moments-count">{String(visibleMoments.length).padStart(2, "0")} MOMENTS</span>
      </div>

      <div className="moments-editorial-grid">
        {visibleMoments.map((moment, index) => (
          <article className={"moment-story-card" + (index === 0 && filter === "All moments" ? " moment-story-card-featured" : "")} key={moment.id}>
            <button className="moment-story-image" type="button" onClick={() => setSelected(moment)} aria-label={"Read " + moment.cardTitle}>
              <img src={moment.src} alt={moment.alt} loading="lazy" decoding="async" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/images/library.jpg.jpeg"; }} />
              <span className="moment-image-copy" aria-hidden="true">
                <small>{moment.label}</small>
                <strong>{moment.cardTitle}</strong>
              </span>
              <span className="moment-image-number">AMG MOMENT {moment.number}</span>
              <span className="moment-image-open" aria-hidden="true">↗</span>
            </button>
            <div className="moment-story-copy">
              <div className="moment-story-meta"><span>{moment.category}</span><span>{moment.label}</span></div>
              <h4>{moment.title}</h4>
              <p>{moment.excerpt || moment.story}</p>
              <button className="moment-read-link" type="button" onClick={() => setSelected(moment)}>Explore this moment <span aria-hidden="true">→</span></button>
            </div>
          </article>
        ))}
      </div>

      <aside className="moments-closing">
        <span className="moments-overline">THE STORY CONTINUES</span>
        <h3>Every day brings<br /><em>a new possibility.</em></h3>
        <p>From first discoveries to proud milestones, there is always something meaningful happening in a learning community.</p>
        <span className="moments-closing-mark">AMG LIBRARY · KIBRA</span>
      </aside>

      {selected ? (
        <div className="moment-lightbox" role="dialog" aria-modal="true" aria-label={selected.cardTitle} onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
          <button ref={closeButtonRef} className="moment-close" type="button" onClick={() => setSelected(null)} aria-label="Close story">×</button>
          <button className="moment-arrow moment-prev" type="button" onClick={() => move(-1)} aria-label="Previous moment">‹</button>
          <article className="moment-story-modal">
            <div className="moment-modal-image"><img src={selected.src} alt={selected.alt} onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/images/library.jpg.jpeg"; }} /></div>
            <div className="moment-modal-copy">
              <span className="moments-overline">{selected.category} · MOMENT {selected.number}</span>
              <h3>{selected.title}</h3>
              <p>{selected.story}</p>
              <span className="moment-modal-signoff">AMG LIBRARY — STORIES BEYOND THE SHELVES</span>
            </div>
          </article>
          <button className="moment-arrow moment-next" type="button" onClick={() => move(1)} aria-label="Next moment">›</button>
        </div>
      ) : null}
    </section>
  );
}
