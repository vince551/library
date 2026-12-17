import React from "react";
import "../styles/about-section.css";

const aboutCards = [
  {
    src: "/images/mentor.jpg.jpeg",
    alt: "Mentorship and guidance within the AMG Library community",
    title: "Guidance, mentorship & learning",
    copy: "Encouraging learners as they explore ideas, build confidence and grow."
  },
  {
    src: "/images/team.jpg.jpeg",
    alt: "AMG Library team working together",
    title: "The people behind the library",
    copy: "A community effort built around access, reading and lifelong learning."
  },
  {
    src: "/images/team1.jpg.jpeg",
    alt: "AMG Library team and community",
    title: "Our wider community",
    copy: "People whose participation helps make the library a welcoming place to learn."
  }
];

export function AboutSection({ active }) {
  return (
    <section
      id="aboutSection"
      className={"section amg-about-page" + (active ? " active" : "")}
      aria-labelledby="about-amg-title"
    >
      <div className="about-amg-inner">
        <header className="about-amg-heading">
          <p className="about-amg-eyebrow">ABOUT AMG LIBRARY</p>
          <h1 id="about-amg-title">A welcoming space to learn, read and grow</h1>
          <p className="about-amg-intro">
            AMG Library connects learners with books, digital learning resources and a
            supportive reading community. From early learning to university, we help
            every member discover knowledge, build confidence and develop lifelong
            learning habits.
          </p>
        </header>

        <div className="about-amg-cards">
          {aboutCards.map((card, index) => (
            <article className="about-amg-card" key={card.title}>
              <div className="about-amg-card-image">
                <img src={card.src} alt={card.alt} loading="lazy" />
                <span className="about-amg-card-number">0{index + 1}</span>
              </div>
              <div className="about-amg-card-copy">
                <h2>{card.title}</h2>
                <p>{card.copy}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
