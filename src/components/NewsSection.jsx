import { useMemo, useState } from "react";
import { AnnouncementCards } from "./AnnouncementCards";
import "../styles/news-events.css";

export function NewsSection({ active, posts = [] }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const announcementCount = posts.filter(post => post.type !== "event").length;
  const eventCount = posts.filter(post => post.type === "event").length;
  const visiblePosts = useMemo(() => posts.filter(post => {
    const matchesType = filter === "all" || (filter === "events" ? post.type === "event" : post.type !== "event");
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [post.title, post.body, post.excerpt, post.category].some(value => String(value || "").toLowerCase().includes(term));
    return matchesType && matchesSearch;
  }), [posts, filter, search]);

  return (
    <section id="newsSection" className={"section" + (active ? " active" : "")}>
      <div className="section-header news-page-header">
        <div className="news-header-copy">
          <span className="news-eyebrow">FROM THE LIBRARY</span>
          <h2>News &amp; Events</h2>
          <p>Stay connected with library notices, upcoming events and opportunities to learn, participate and grow.</p>
        </div>
        <div className="news-header-stats" aria-label="Published updates">
          <span className="news-stat">
            <strong>{announcementCount}</strong>
            <span>{announcementCount === 1 ? "Published update" : "Published updates"}</span>
          </span>
          <span className="news-stat-divider" aria-hidden="true" />
          <span className="news-stat">
            <strong>{eventCount}</strong>
            <span>{eventCount === 1 ? "Event" : "Events"}</span>
          </span>
        </div>
        <span className="news-header-orbit news-orbit-one" aria-hidden="true" />
        <span className="news-header-orbit news-orbit-two" aria-hidden="true" />
      </div>

      <div className="news-list-heading">
        <div>
          <span className="news-eyebrow">THE LATEST</span>
          <h3>What’s happening at AMG</h3>
        </div>
        <span className="news-list-note">{visiblePosts.length} {visiblePosts.length === 1 ? "story" : "stories"} to explore</span>
      </div>
      <div className="news-discovery-toolbar">
        <div className="news-discovery-filters" role="group" aria-label="Filter library updates">
          <button type="button" className={filter === "all" ? "active" : ""} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All updates</button>
          <button type="button" className={filter === "announcements" ? "active" : ""} aria-pressed={filter === "announcements"} onClick={() => setFilter("announcements")}>Announcements</button>
          <button type="button" className={filter === "events" ? "active" : ""} aria-pressed={filter === "events"} onClick={() => setFilter("events")}>Events</button>
        </div>
        <label className="news-discovery-search"><span aria-hidden="true">⌕</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search library updates…" aria-label="Search library updates"/></label>
      </div>
      <AnnouncementCards
        id="announcementsList"
        items={visiblePosts}
        emptyText={posts.length ? "No updates match your search. Try another keyword or choose a different filter." : "There are no updates just yet. Check back soon for library news, events and learning opportunities."}
      />
    </section>
  );
}
