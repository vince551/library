import React from "react";
import "../styles/about-section.css";

const gallery = [
  { src:"/images/mentor.jpg.jpeg", alt:"A mentor supporting learners during a library learning session", tag:"Guidance & mentorship", copy:"Encouragement and guidance help learners build confidence in their abilities." },
  { src:"/images/activity1.jpg.jpeg", alt:"Learners participating in an educational activity", tag:"Learning in action", copy:"Reading, discussion and shared activities turn curiosity into discovery." },
  { src:"/images/award1.jpg.jpeg", alt:"A learner achievement and recognition moment", tag:"Celebrating progress", copy:"Every milestone matters. We celebrate effort, commitment and growth." },
  { src:"/images/team.jpg.jpeg", alt:"AMG Library team members working together", tag:"People behind the mission", copy:"A community-minded team working to make learning welcoming and accessible." },
  { src:"/images/team1.jpg.jpeg", alt:"AMG Library community gathered together", tag:"A connected community", copy:"Families, learners and supporters all have a part in building a reading culture." },
  { src:"/images/library.jpg.jpeg", alt:"The AMG Library learning and reading environment", tag:"A place to discover", copy:"A welcoming environment where books, ideas and opportunity meet." }
];

const values = [
  ["Access for all","We believe every learner deserves the chance to find useful knowledge and learning resources."],
  ["Curiosity","We encourage questions, exploration and the confidence to discover new ideas."],
  ["Growth","We value steady progress, reading habits and learning that continues throughout life."],
  ["Community","We believe learning is stronger when people support, encourage and learn alongside one another."]
];

export function AboutSection({ active, onNavigate, onOpenAuth }) {
  return <section id="aboutSection" className={"section amg-about-page" + (active ? " active" : "")}>
    <header className="about-hero">
      <div className="about-hero-copy">
        <p className="about-kicker">OUR STORY · OUR PURPOSE · OUR COMMUNITY</p>
        <h1>Knowledge opens doors.<br/><span>Every learner deserves a key.</span></h1>
        <p>AMG Library is a welcoming learning space in Kibra, Nairobi, connecting readers with books, digital resources and opportunities to grow—from early learning to university and beyond.</p>
        <div className="about-hero-actions">
          <button className="btn btn-primary btn-lg" onClick={() => onNavigate("libShelfSection")}>Explore the library <span>→</span></button>
          <button className="btn btn-secondary btn-lg" onClick={() => onOpenAuth("register")}>Become a member</button>
        </div>
        <div className="about-location"><span>⌖</span> Kibra, Nairobi, Kenya <i/> Learn · Discover · Grow</div>
      </div>
      <div className="about-hero-visual">
        <img className="about-hero-main" src="/images/library.jpg.jpeg" alt="The AMG Library reading and learning environment"/>
        <img className="about-hero-inset" src="/images/learn.jpg" alt="Learners building knowledge together"/>
        <div className="about-image-caption"><b>AMG LIBRARY</b><span>A place to read, discover and become.</span></div>
        <span className="about-visual-stamp">OPEN<br/>A BOOK<br/>OPEN<br/>POSSIBILITIES</span>
      </div>
    </header>

    <section className="about-intro-grid">
      <div><p className="about-kicker">WHO WE ARE</p><h2>A library is more than a room full of books.</h2></div>
      <div><p>It is a place where questions are welcomed, ideas take shape and people discover what they are capable of. AMG Library brings together a love of reading, access to learning materials and a community that believes education can create meaningful possibilities.</p><p>Whether someone is beginning their reading journey, preparing for examinations, researching a topic or simply exploring a new interest, the library exists to make that journey easier to begin and rewarding to continue.</p></div>
    </section>

    <section className="about-story-band">
      <div className="about-story-image"><img src="/images/activity1.jpg.jpeg" alt="Learners taking part in a library activity"/><span>LEARNING IS A JOURNEY</span></div>
      <div className="about-story-copy"><p className="about-kicker">OUR STORY</p><h2>Rooted in community. Driven by possibility.</h2><p>AMG Library is grounded in a simple belief: access to knowledge should not be limited by a learner’s age or stage of education. We aim to create an environment where people can develop reading habits, strengthen their studies and discover new interests.</p><p>Our story continues through the learners who walk through our doors, the books they explore, the milestones they reach and the people who help make learning possible.</p></div>
    </section>

    <section className="about-purpose-grid">
      <article className="about-purpose-card"><span>01 / OUR MISSION</span><h2>Make knowledge accessible.</h2><p>To provide an inclusive, learner-centred library where people at different stages can access books, useful learning resources and a supportive environment for personal and academic growth.</p></article>
      <article className="about-purpose-card about-vision"><span>02 / OUR VISION</span><h2>A community empowered by learning.</h2><p>To nurture curious, confident and informed readers who use knowledge, creativity and lifelong learning to shape brighter futures for themselves and their communities.</p></article>
    </section>

    <section className="about-values">
      <div className="about-section-heading"><div><p className="about-kicker">WHAT GUIDES US</p><h2>Our values, in every page.</h2></div><p>The principles that shape how we welcome learners, care for resources and build a culture of reading.</p></div>
      <div className="about-values-grid">{values.map((v,i)=><article key={v[0]}><span>0{i+1}</span><h3>{v[0]}</h3><p>{v[1]}</p></article>)}</div>
    </section>

    <section className="about-offer">
      <div className="about-section-heading"><div><p className="about-kicker">HOW WE SUPPORT LEARNERS</p><h2>Resources for every stage of the journey.</h2></div><p>From discovering a new story to working towards an academic goal, the library offers practical ways to keep learning.</p></div>
      <div className="about-offer-grid">
        <article><b>01</b><h3>Books & reading</h3><p>Explore physical books across subjects, interests and reading levels.</p></article>
        <article><b>02</b><h3>Digital learning</h3><p>Discover e-books and digital materials that extend learning beyond print.</p></article>
        <article><b>03</b><h3>Study & research</h3><p>Find resources that support schoolwork, revision, research and independent study.</p></article>
        <article><b>04</b><h3>Membership services</h3><p>Use a digital membership profile to follow requests, borrowing activity and library updates.</p></article>
        <article><b>05</b><h3>Activities & events</h3><p>Stay connected with reading activities, announcements and community moments.</p></article>
        <article><b>06</b><h3>Encouragement</h3><p>Be part of a learning culture that recognises effort, curiosity and progress.</p></article>
      </div>
    </section>

    <section className="about-gallery">
      <div className="about-section-heading"><div><p className="about-kicker">LIFE AT AMG LIBRARY</p><h2>People. Progress. Possibility.</h2></div><p>Real moments help tell our story. A glimpse of the people, activities and shared experiences that give the library its character.</p></div>
      <div className="about-photo-mosaic">{gallery.map((item,i)=><figure className={"about-photo about-photo-"+(i+1)} key={item.tag}><img src={item.src} alt={item.alt} loading="lazy"/><figcaption><span>{item.tag}</span><p>{item.copy}</p></figcaption></figure>)}</div>
      <button className="about-gallery-link" onClick={() => onNavigate("momentsSection")}>See more Library Moments <span>↗</span></button>
    </section>

    <section className="about-future">
      <div><p className="about-kicker">LOOKING AHEAD</p><h2>Building a stronger reading culture, one learner at a time.</h2><p>We want AMG Library to keep growing as a place where more people can find resources, feel encouraged to learn and take the next step towards their goals. The future is built through access, participation and a shared belief in the power of education.</p></div>
      <img src="/images/award1.jpg.jpeg" alt="Learner achievement representing progress and future possibilities" loading="lazy"/>
    </section>

    <section className="about-join"><div><p className="about-kicker">BE PART OF THE STORY</p><h2>Your next chapter can start here.</h2><p>Explore the collection, become a member and make learning part of your everyday life.</p></div><div><button className="btn btn-primary btn-lg" onClick={() => onNavigate("libShelfSection")}>Browse the collection →</button><button className="btn btn-secondary btn-lg" onClick={() => onOpenAuth("register")}>Join AMG Library</button></div></section>
  </section>;
}
