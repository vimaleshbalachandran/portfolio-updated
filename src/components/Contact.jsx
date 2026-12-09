import React from 'react';
import { FaEnvelope, FaLinkedin, FaGithub } from 'react-icons/fa';
import './Contact.css';

const Contact = () => {
  return (
    <section id="contact" className="contact-section">
      <h2 className="section-title">Get In <span>Touch</span></h2>
      <div className="contact-container">
        
        <a href="mailto:vimaleshbalachandran@gmail.com" className="contact-card">
          <FaEnvelope className="icon" />
          <h3>Email</h3>
          <p>vimaleshbalachandran@gmail.com</p>
        </a>

        <a href="https://www.linkedin.com/in/vimaleshbalachandran" target="_blank" rel="noreferrer" className="contact-card">
          <FaLinkedin className="icon" />
          <h3>LinkedIn</h3>
          <p>Connect with me</p>
        </a>

        <a href="https://github.com/vimaleshbalachandran" target="_blank" rel="noreferrer" className="contact-card">
          <FaGithub className="icon" />
          <h3>GitHub</h3>
          <p>Check my code</p>
        </a>

      </div>
      <footer className="footer">
        <p>© {new Date().getFullYear()} VIMALESH</p>
      </footer>
    </section>
  );
};

export default Contact;