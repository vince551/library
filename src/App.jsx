import { memo, useCallback, useEffect, useRef, useState } from "react";
import { ToastProvider, useToast } from "./store/ToastProvider";
import { AuthProvider, useAuth } from "./store/AuthProvider";
import { LibraryProvider, useLibrary } from "./store/LibraryProvider";
import { Navbar } from "./components/Navbar";
import { LearnerSidebar } from "./components/LearnerSidebar";
import { Hero } from "./components/Hero";
import { AboutSection } from "./components/AboutSection";
import { LibShelf } from "./components/LibShelf";
import { MemberProfile } from "./components/MemberProfile";
import { NewsSection } from "./components/NewsSection";
import { GallerySection } from "./components/GallerySection";
import { AuthModal } from "./components/AuthModal";
import { Desk } from "./components/librarian/Desk";
import { MembershipVerificationPage } from "./components/MembershipVerificationPage";
import "./styles/institutional-footer.css";
import "./styles/homepage-five-polish.css";
import "./styles/learner-portal-refresh.css";
import "./styles/learner-portal-complete.css";
import "./styles/attendance-operations.css";
import "./styles/amg-reference-design.css";
import "./styles/fixed-navigation.css";

// Capture and immediately remove password-reset credentials from the address bar.
// New reset links use the URL fragment; legacy query-string links are scrubbed too.
const INITIAL_RESET_TOKEN = (() => {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  const queryToken = url.searchParams.get("resetToken") || "";
  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));
  const hashToken = hashParams.get("resetToken") || "";
  const token = hashToken || queryToken;
  if (token) {
    url.searchParams.delete("resetToken");
    hashParams.delete("resetToken");
    url.hash = hashParams.toString() ? hashParams.toString() : "";
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  }
  return token;
})();

const MemoNavbar = memo(Navbar);
const MemoHero = memo(Hero);
const MemoAboutSection = memo(AboutSection);
const MemoLibShelf = memo(LibShelf);
const MemoMemberProfile = memo(MemberProfile);
const MemoNewsSection = memo(NewsSection);
const MemoGallerySection = memo(GallerySection);
const MemoDesk = memo(Desk);

const VALID_SECTIONS = new Set([
  "heroSection",
  "aboutSection",
  "libShelfSection",
  "profileSection",
  "newsSection",
  "momentsSection",
  "librarianSection"
]);

function getInitialSection() {
  try {
    const saved = sessionStorage.getItem("amg_current_section");
    return VALID_SECTIONS.has(saved) ? saved : "heroSection";
  } catch {
    return "heroSection";
  }
}

function Shell() {
  const { user, librarian, ready } = useAuth();
  const { books, ebooks, publicPosts } = useLibrary();
  const { showToast } = useToast();
  const [section, setSection] = useState(getInitialSection);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const previousSection = useRef(section);

  useEffect(() => {
    if (INITIAL_RESET_TOKEN) {
      setAuthMode("login");
      setAuthOpen(true);
    }
  }, []);

  useEffect(() => {
    if (previousSection.current === section) return;
    previousSection.current = section;
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(section);
      if (!target) return;
      const heading = target.querySelector("h1, h2, h3") || target;
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [section]);

  useEffect(() => {
    try {
      sessionStorage.setItem("amg_current_section", section);
    } catch {
      // Session storage may be unavailable in private browsing; navigation still works.
    }
  }, [section]);

  useEffect(() => {
    if (!ready) return;
    if (!user && (section === "profileSection" || section === "librarianSection")) {
      setSection("heroSection");
    } else if (user && section === "librarianSection" && !librarian) {
      setSection("profileSection");
    }
  }, [ready, user, librarian, section]);

  const showSection = useCallback((id) => {
    if (!VALID_SECTIONS.has(id)) return;
    if (id === "profileSection" && !user) {
      setAuthMode("login");
      setAuthOpen(true);
      showToast("Log in to view your profile.", "error");
      return;
    }
    if (id === "librarianSection" && !librarian) {
      setAuthMode("login");
      setAuthOpen(true);
      showToast("Sign in with your librarian account to open the staff workspace.", "error");
      return;
    }
    setSection(id);
  }, [user, librarian, showToast]);

  const openAuth = useCallback((mode) => {
    setAuthMode(mode || "login");
    setAuthOpen(true);
  }, []);

  return <>
    {user?.role === "member" ? <LearnerSidebar section={section} onNavigate={showSection} /> : section !== "librarianSection" ? <MemoNavbar section={section} onNavigate={showSection} onOpenAuth={openAuth} /> : null}
    {section !== "librarianSection" ? <main className={"container learner-experience" + (user?.role === "member" ? " amg-learner-main" : "")}>
      <MemoHero active={section === "heroSection"} onNavigate={showSection} onOpenAuth={openAuth} books={books} ebooks={ebooks} posts={publicPosts} />
      <MemoLibShelf active={section === "libShelfSection"} onOpenAuth={openAuth} />
      <MemoAboutSection active={section === "aboutSection"} onNavigate={showSection} onOpenAuth={openAuth} />
      <MemoMemberProfile active={section === "profileSection"} />
      <MemoNewsSection active={section === "newsSection"} posts={publicPosts} />
      <MemoGallerySection active={section === "momentsSection"} posts={publicPosts} />
    </main> : null}
    <MemoDesk active={section === "librarianSection" && librarian} />
    {section !== "librarianSection" ? <footer className="site-footer amg-institutional-footer">
      <div className="footer-main">
        <div className="footer-brand-column">
          <button className="footer-brand" type="button" onClick={() => showSection("heroSection")} aria-label="AMG Library home">
            <img src="/images/logo.jpg" alt="" onError={event => { event.currentTarget.style.display = "none"; }} />
            <span>AMG <b>LIBRARY KIBRA</b></span>
          </button>
          <p>A welcoming place to read, discover knowledge and grow — supporting learners from PP to university and beyond.</p>
          <span className="footer-location"><span aria-hidden="true">⌖</span> Kibra, Nairobi, Kenya</span>
          <div className="footer-contact">
            <a href="mailto:edwinmuga99@gmail.com"><span aria-hidden="true">✉</span> edwinmuga99@gmail.com</a>
            <a href="tel:+254726908936"><span aria-hidden="true">☎</span> +254 726 908936</a>
          </div>
        </div>
        <div className="footer-link-column">
          <h2>Explore</h2>
          <button type="button" onClick={() => showSection("heroSection")}>Home</button>
          <button type="button" onClick={() => showSection("libShelfSection")}>Library catalogue</button>
          <button type="button" onClick={() => showSection("newsSection")}>News &amp; Events</button>
          <button type="button" onClick={() => showSection("momentsSection")}>Library Moments</button>
        </div>
        <div className="footer-link-column">
          <h2>Our community</h2>
          <button type="button" onClick={() => showSection("heroSection")}>About AMG Library</button>
          <button type="button" onClick={() => showSection("momentsSection")}>Activities &amp; achievements</button>
          <button type="button" onClick={() => openAuth("register")}>Become a member</button>
          <button type="button" onClick={() => openAuth("login")}>Learner sign in</button>
        </div>
        <div className="footer-note-column">
          <span className="footer-note-mark" aria-hidden="true">AMG</span>
          <h2>Learn. Discover. Grow.</h2>
          <p>Every learner deserves the opportunity to discover what knowledge can make possible.</p>
          <button type="button" className="footer-back-top" onClick={() => { showSection("heroSection"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Back to top ↑</button>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} AMG Library. All rights reserved.</span>
        <span>Knowledge for every learner.</span>
      </div>
    </footer> : null}
    <AuthModal initialResetToken={INITIAL_RESET_TOKEN} open={authOpen} mode={authMode} onClose={() => setAuthOpen(false)} onModeChange={setAuthMode} />
    <div className="amg-floating-contact" aria-label="Contact AMG Library">
      <a className="amg-floating-contact-link amg-floating-email" href="mailto:edwinmuga99@gmail.com" aria-label="Email AMG Library">
        <span className="amg-floating-contact-icon" aria-hidden="true">✉</span>
        <span className="amg-floating-contact-label">Email us</span>
      </a>
      <a className="amg-floating-contact-link amg-floating-phone" href="tel:+254726908936" aria-label="Call AMG Library">
        <span className="amg-floating-contact-icon" aria-hidden="true">☎</span>
        <span className="amg-floating-contact-label">Call us</span>
      </a>
    </div>
  </>;
}

export default function App() {
  return <ToastProvider><AuthProvider><LibraryProvider><Shell /></LibraryProvider></AuthProvider></ToastProvider>;
}
