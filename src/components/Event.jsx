import React from 'react';
import './Event.css';

const Event = () => {
  const eventData = [
    {
      title: "Smart India Hackathon",
      date: "March 2026",
      description: "Developed a prototype for rural healthcare tracking.",
      tag: "Winner",
      image: "path-to-your-sih-image.jpg" // Replace with your image link
    },
    {
      title: "GDG Meetup",
      date: "Feb 2026",
      description: "Explored Gemini API and cloud deployment strategies.",
      tag: "Attendee",
      image: "path-to-your-gdg-image.jpg"
    },
    {
      title: "Police Akka Project",
      date: "Dec 2025",
      description: "Built a safety ecosystem for women protection.",
      tag: "Project",
      image: "path-to-your-project-image.jpg"
    }
  ];

  return (
    <section className="events-section" id="events">
      <h2 className="section-title">Events & <span className="highlight">Achievements</span></h2>
      
      <div className="event-marquee">
        <div className="event-marquee-content">
          {[...eventData, ...eventData].map((event, index) => (
            <div className="event-card" key={index}>
              <div className="card-image-wrapper">
                <img src={event.image} alt={event.title} className="event-image" />
                <span className="event-tag">{event.tag}</span>
              </div>
              <div className="card-body">
                <h3 className="event-title">{event.title}</h3>
                <p className="event-date">{event.date}</p>
                <p className="event-description">{event.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Event;