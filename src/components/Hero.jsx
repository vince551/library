import { useRef } from "react";
import { useAuth } from "../store/AuthProvider";
import { LearnerDashboard } from "./LearnerDashboard";
import { AnimatedCounter } from "./AnimatedCounter";
import { AnnouncementCards } from "./AnnouncementCards";
import { FeaturedBooks } from "./FeaturedBooks";
import { useHeroParallax, useRevealTargets } from "../hooks/useHeroEffects";
import "../styles/homepage-story.css";

const LEVELS = [
  "PP & Pre-Primary", "Primary", "Junior Secondary", "Senior Secondary",
  "High School", "University", "General Reading"
];

const JOURNEY = [
  { title: "Register", body: "Share your learner and parent or guardian details to request membership." },
  { title: "Get approved", body: "The librarian reviews your request before borrowing features are unlocked." },
  { title: "Read and grow", body: "Explore the catalogue, request books and keep your membership card handy." }
];

const SERVICES = [
  { title: "Explore the Lib Shelf", body: "Search books by title, author or category and discover your next read." },
  { title: "Digital membership", body: "Receive a member card with a unique library number, barcode and QR code." },
  { title: "Book borrowing", body: "Request available books and follow the status of requests and loans." },
  { title: "Digital resources", body: "Access e-books and learning materials shared by the library." },
  { title: "Learning activity", body: "Keep track of your library activity and build consistent reading habits." },
  { title: "Community updates", body: "Stay informed about announcements, reading activities and library events." }
];

const VALUES = [
  { title: "Inclusive access", body: "Learning should welcome people from different backgrounds and at different stages." },
  { title: "Curiosity and discovery", body: "We encourage questions, exploration and the joy of finding something new in a book." },
  { title: "Responsibility and care", body: "Members and staff share responsibility for respecting books, people and library spaces." }
];

export function Hero({ active, onNavigate, onOpenAuth, books, ebooks = [], posts }) {
  const { user } = useAuth();
  const galleryRef = useRef(null);
  useHeroParallax(galleryRef);
  useRevealTargets(`${books.length}-${posts.length}`);

  if (user?.role === "member") return <LearnerDashboard active={active} onNavigate={onNavigate} books={books} ebooks={ebooks} posts={posts} />;

  const browse = () => onNavigate("libShelfSection");

  return (
    <section id="heroSection" className={"section" + (active ? " active" : "")}>
      <div className="hero hero-editorial">
        <div className="hero-copy">
          <p className="eyebrow">AMG LIBRARY · YOUR GATEWAY TO KNOWLEDGE</p>
          <h1>Open a Book.<br /><span>Unlock a World.</span></h1>
          <p className="hero-description">Discover books, explore new ideas and build a lifelong love of learning with AMG Library — from PP to university.</p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" type="button" onClick={browse}>
              Explore the Library <span aria-hidden="true">→</span>
            </button>
            <button className="btn btn-secondary btn-lg" type="button" onClick={() => onOpenAuth("login")}>
              Learner Sign In
            </button>
          </div>
          <div className="hero-proof" aria-label="AMG Library benefits">
            <span><i aria-hidden="true">✓</i> Discover books</span>
            <span><i aria-hidden="true">✓</i> Access learning resources</span>
            <span><i aria-hidden="true">✓</i> Grow through reading</span>
          </div>
        </div>

        <div className="hero-gallery" ref={galleryRef} aria-label="Learning at AMG Library">
          <img src="/images/learn.jpg" alt="Learners discovering new knowledge" fetchPriority="high" onError={event => { event.currentTarget.style.display = "none"; }} />
          <img src="https://raw.githubusercontent.com/vince551/library/main/images/library.jpg.jpeg" alt="Learners reading and studying inside the AMG Library" loading="lazy" onError={event => { event.currentTarget.style.display = "none"; }} />
          <img src="https://raw.githubusercontent.com/vince551/library/main/images/toto.jpg.jpeg" alt="AMG Library learners taking part in a study session" loading="lazy" onError={event => { event.currentTarget.style.display = "none"; }} />
          <div className="hero-image-note">
            <span className="hero-note-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z"/></svg></span>
            <span><strong>Every page opens a possibility.</strong><small>Learn · Discover · Grow</small></span>
          </div>
        </div>

        <div className="hero-bottom-line">
          <span>KNOWLEDGE FOR EVERY LEARNER</span>
          <span>AMG LIBRARY <b aria-hidden="true">·</b> LEARN. DISCOVER. GROW.</span>
        </div>
      </div>

      <div className="amg-counter-strip" aria-label="AMG Library at a glance">
        <AnimatedCounter value={books.length + ebooks.length} label="Library resources" />
        <AnimatedCounter value={LEVELS.length} label="Learning stages" />
        <AnimatedCounter value={JOURNEY.length} label="Steps to get started" />
      </div>

      <section className="home-featured-section" aria-labelledby="featuredBooksTitle">
        <div className="featured-heading">
          <div>
            <p className="eyebrow">FIND YOUR NEXT READ</p>
            <h2 id="featuredBooksTitle">Stories, ideas and knowledge await.</h2>
            <p>Explore {books.length + ebooks.length} published library resources, including physical books and digital reading materials.</p>
          </div>
          <div className="featured-heading-actions">
            <button className="text-link-button" type="button" onClick={browse}>
              Browse all books <span aria-hidden="true">↗</span>
            </button>
            <button className="featured-join-button" type="button" onClick={() => onOpenAuth("register")}>
              Become a member <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
        <FeaturedBooks books={books} ebooks={ebooks} onBrowse={browse} />
      </section>

      <section className="home-intro panel" aria-labelledby="aboutAmgTitle">
        <p className="eyebrow">ABOUT AMG LIBRARY</p>
        <h2 id="aboutAmgTitle">A welcoming space to learn, read and grow</h2>
        <p>AMG Library connects learners with books, digital learning resources and a supportive reading community. From early learning to university, we help every member discover knowledge, build confidence and develop lifelong learning habits.</p>
        <div className="about-photo-row">
          <article className="about-photo-card">
            <img src="https://raw.githubusercontent.com/vince551/library/main/images/mentor.jpg.jpeg" alt="Mentorship and guidance within the AMG Library community" loading="lazy" />
            <div><strong>Guidance, mentorship & learning</strong><p>Encouraging learners as they explore ideas, build confidence and grow.</p></div>
          </article>
          <article className="about-photo-card">
            <img src="https://raw.githubusercontent.com/vince551/library/main/images/team.jpg.jpeg" alt="AMG Library team working together" loading="lazy" />
            <div><strong>The people behind the library</strong><p>A community effort built around access, reading and lifelong learning.</p></div>
          </article>
          <article className="about-photo-card">
            <img src="https://raw.githubusercontent.com/vince551/library/main/images/team1.jpg.jpeg" alt="AMG Library team and community" loading="lazy" />
            <div><strong>Our wider community</strong><p>People whose participation helps make the library a welcoming place to learn.</p></div>
          </article>
        </div>
      </section>

      <div className="home-purpose-grid">
        <article className="purpose-card mission-card">
          <p className="eyebrow">OUR MISSION</p>
          <h2>Make knowledge accessible</h2>
          <p>To provide an inclusive, learner-centred library where people of every learning level can access useful books, reliable resources and opportunities to grow through reading.</p>
        </article>
        <article className="purpose-card vision-card">
          <p className="eyebrow">OUR VISION</p>
          <h2>A community of confident readers</h2>
          <p>To nurture curious, informed and empowered learners who use knowledge, creativity and lifelong reading to build brighter futures for themselves and their communities.</p>
        </article>
      </div>


      <section className="home-story-section" aria-labelledby="homeStoryTitle">
        <div className="home-story-heading">
          <div>
            <p className="eyebrow">THE AMG LIBRARY EXPERIENCE</p>
            <h2 id="homeStoryTitle">A place where learning becomes part of life.</h2>
            <p>More than access to books, a library experience should encourage curiosity, recognise progress and bring people together around knowledge.</p>
          </div>
          <span className="home-story-mark" aria-hidden="true">AMG<span>✳</span></span>
        </div>
        <div className="home-story-grid">
          <article className="home-story-card">
            <img src="https://raw.githubusercontent.com/vince551/library/main/images/activity1.jpg.jpeg" alt="Learners taking part in an AMG Library learning activity" loading="lazy" />
            <div className="home-story-card-copy"><span>01 / DISCOVER</span><h3>Make room for curiosity</h3><p>Every new topic, question and book can become the beginning of a wider learning journey.</p></div>
          </article>
          <article className="home-story-card">
            <img src="https://raw.githubusercontent.com/vince551/library/main/images/award1.jpg.jpeg" alt="AMG Library celebrating learner achievement" loading="lazy" />
            <div className="home-story-card-copy"><span>02 / CELEBRATE</span><h3>Recognise every milestone</h3><p>Progress deserves encouragement. We value the effort, commitment and achievements that keep learners moving forward.</p></div>
          </article>
          <article className="home-story-card">
            <img src="https://raw.githubusercontent.com/vince551/library/main/images/team1.jpg.jpeg" alt="AMG Library community coming together" loading="lazy" />
            <div className="home-story-card-copy"><span>03 / CONNECT</span><h3>Grow through community</h3><p>Reading is strengthened when learners, families and the wider community share a commitment to learning.</p></div>
          </article>
        </div>
        <button className="home-story-link" type="button" onClick={() => onNavigate("momentsSection")}>Explore Library Moments <span aria-hidden="true">↗</span></button>
      </section>

      <section className="home-services panel" aria-labelledby="servicesTitle">
        <div className="section-header">
          <p className="eyebrow">WHAT YOU CAN DO HERE</p>
          <h2 id="servicesTitle">More than a bookshelf</h2>
          <p>Practical library services designed around the learner.</p>
        </div>
        <div className="home-feature-grid">
          {SERVICES.map(item => (
            <article className="home-feature" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-journey panel" aria-labelledby="journeyTitle">
        <div className="section-header">
          <p className="eyebrow">GETTING STARTED</p>
          <h2 id="journeyTitle">Your library journey in three steps</h2>
        </div>
        <div className="journey-grid">
          {JOURNEY.map((step, index) => (
            <article key={step.title}>
              <span className="journey-number">{String(index + 1).padStart(2, "0")}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-levels panel" aria-labelledby="levelsTitle">
        <div className="section-header">
          <p className="eyebrow">LEARNING FOR EVERY STAGE</p>
          <h2 id="levelsTitle">A place for every learner</h2>
          <p>Explore resources that support different stages of education.</p>
        </div>
        <div className="level-chips">
          {LEVELS.map(level => <span key={level}>{level}</span>)}
        </div>
      </section>

      <section className="home-values panel" aria-labelledby="valuesTitle">
        <div className="section-header">
          <p className="eyebrow">OUR COMMITMENT</p>
          <h2 id="valuesTitle">A library built around learners</h2>
        </div>
        <div className="values-grid">
          {VALUES.map(item => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-cta">
        <div>
          <p className="eyebrow">START YOUR NEXT CHAPTER</p>
          <h2>There is always something new to discover.</h2>
          <p>Join the AMG Library community and make reading part of your growth.</p>
        </div>
        <div className="hero-actions">
          <button className="btn btn-primary btn-lg" type="button" onClick={browse}>Browse books</button>
          <button className="btn btn-secondary btn-lg" type="button" onClick={() => onOpenAuth("register")}>Join the library</button>
        </div>
      </section>

      <section className="panel home-announcements-panel" aria-labelledby="announcementsTitle">
        <div className="section-header home-announcements-heading">
          <div>
            <p className="eyebrow">FROM THE LIBRARY</p>
            <h2 id="announcementsTitle">What’s happening at AMG</h2>
            <p>Updates, activities and important notices from our library community.</p>
          </div>
          <button className="text-link-button" type="button" onClick={() => onNavigate("newsSection")}>
            View all news &amp; events <span aria-hidden="true">↗</span>
          </button>
        </div>
        <AnnouncementCards
          id="homeAnnouncements"
          items={posts.filter(post => post.type !== "moment").slice(0, 3)}
          emptyText="New announcements and events will appear here as soon as the library publishes them."
        />
      </section>
    </section>
  );
}
