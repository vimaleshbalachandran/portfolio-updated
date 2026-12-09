import React from 'react';
import './About.css';

const About = () => {
  return (
    <section id="about" className="about-section">
      <h2 className="section-title">About <span>Me</span></h2>
      <div className="about-content">
        <p>
          Hello! I'm Vimalesh, a student developer. I enjoy turning complex 
          problems into simple, beautiful designs.
        </p>
        <p>
          Currently, I'm focused on mastering <strong>React</strong> and 
          improving my skills in modern UI/UX to build better user experiences.
        </p>
      </div>
    </section>
  );
};

export default About;