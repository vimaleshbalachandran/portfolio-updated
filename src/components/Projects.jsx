// src/components/Projects.jsx
import React from 'react';
import './Projects.css';

const Projects = () => {
  return (
    <section id="projects" className="projects-section">
      <h2 className="section-title">Featured <span>Projects</span></h2>
      
      <div className="projects-grid">
        
        {/* Project Card 1: Police Akka */}
        <div className="project-card">
          <div className="project-image">
           {/* <img src="/path-to-your-photo1.jpg" alt="Police Akka Project" />*/}
          </div>
          <h3>Police Akka Portal</h3>
          <p>A women and child protection ecosystem developed for a college hackathon.</p>
          <div className="tech-tags">
            <span>React</span>
            <span>CSS</span>
          </div>
          <div className="project-links">
            <a href="https://github.com/your-profile" target="_blank" rel="noreferrer"></a>
            <a href="#" className="live-link">View project →</a>
          </div>
        </div>

        {/* Project Card 2: Your Next Project */}
        <div className="project-card">
           <div className="project-image">
            {/*<img src="/path-to-your-photo2.jpg" alt="Project Two" />*/}
          </div>
          <h3>Data Analytics Dashboard</h3>
          <p>A clean interface for visualizing complex data sets with real-time updates.</p>
          <div className="tech-tags">
            <span>JavaScript</span>
            <span>Node.js</span>
          </div>
          <div className="project-links">
            <a href="https://github.com/your-profile" target="_blank" rel="noreferrer"></a>
            <a href="#" className="live-link">Live View →</a>
          </div>
        </div>

      </div>
    </section>
  );
};

export default Projects;