import React from 'react';
import { SiPython, SiJavascript, SiHtml5, SiGit, SiGithub, SiVite, SiNodedotjs, SiOpenjdk } from 'react-icons/si';
import { IoLogoCss3 } from 'react-icons/io';
import './Skills.css';

const skills = [
  { name: "Python", icon: <SiPython /> },
  { name: "JavaScript", icon: <SiJavascript /> },
  { name: "HTML5", icon: <SiHtml5 /> },
  { name: "CSS3", icon: <IoLogoCss3 /> },
  { name: "Git", icon: <SiGit /> },
  { name: "GitHub", icon: <SiGithub /> },
  { name: "Vite", icon: <SiVite /> },
  { name: "Node.js", icon: <SiNodedotjs /> },
  { name: "Java", icon: <SiOpenjdk /> },
];

// --- CHECK THIS LINE BELOW ---
const SkillSection = () => { 
  return (
    <section className="skills-container">
      <h2 className="skills-title">
        My <span className="highlight">Skills</span>
      </h2>

      <div className="marquee">
        <div className="marquee-content">
          {[...skills, ...skills].map((skill, index) => (
            <div key={index} className="skill-card">
              <span className="skill-icon">{skill.icon}</span>
              <span className="skill-name">{skill.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SkillSection; // This matches the name above