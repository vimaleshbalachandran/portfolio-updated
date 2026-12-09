import React from 'react';
import './Navbar.css';

const Navbar = () => {
  return (
    <nav className="navbar">
      <div className="nav-container">
        {/* EDIT THIS: Change 'MyPortfolio' to your name or initials */}
        <div className="logo">My<span>Portfolio</span></div>
        
        <ul className="nav-menu">
          <li><a href="#home">Home</a></li>
          <li><a href="#projects">Projects</a></li>
          <li><a href="#about">About</a></li>
          <li><a href="#contact" className="contact-link">Contact</a></li>
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;