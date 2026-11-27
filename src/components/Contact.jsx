
import { useState } from 'react'
import {
  ArrowUpRight,
  Mail,
  MapPin,
  Phone,
  Send,
  CheckCircle2,
} from 'lucide-react'

function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    eventType: '',
    message: '',
  })

  const [submitted, setSubmitted] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    // Frontend demonstration only.
    // Backend and email integration will be added later.
    setSubmitted(true)

    setFormData({
      name: '',
      email: '',
      eventType: '',
      message: '',
    })
  }

  return (
    <section
      className="contact-section"
      id="contact"
      data-nav-theme="light"
    >
      <div className="contact-container">

        {/* Contact Heading */}
        <div className="contact-heading">
          <p className="section-eyebrow">
            03 / LET'S CREATE SOMETHING
          </p>

          <h2>
            Every moment
            <br />
            deserves a <em>story.</em>
          </h2>

          <p className="contact-intro">
            Have a wedding, celebration, event, or creative project in mind?
            Let's talk about how we can turn your moments into memories.
          </p>
        </div>

        {/* Contact Content */}
        <div className="contact-content">

          {/* Contact Details */}
          <div className="contact-details">
            <p className="contact-label">GET IN TOUCH</p>

            <a
              href="mailto:yourmail@example.com"
              className="contact-detail-link"
            >
              <Mail size={19} />
              <span>yourmail@example.com</span>
              <ArrowUpRight size={17} />
            </a>

            <a
              href="tel:+910000000000"
              className="contact-detail-link"
            >
              <Phone size={19} />
              <span>+91 XXXXX XXXXX</span>
              <ArrowUpRight size={17} />
            </a>

            <div className="contact-detail-link location-link">
              <MapPin size={19} />
              <span>Andhra Pradesh, India</span>
            </div>

            {/* Social Links */}
            <div className="contact-socials">
              <p className="contact-label">FOLLOW THE JOURNEY</p>

              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <span className="instagram-text">◎</span>
                INSTAGRAM
                <ArrowUpRight size={15} />
              </a>
            </div>

            <p className="contact-note">
              AVAILABLE FOR WEDDINGS · EVENTS · PORTRAITS
            </p>
          </div>

          {/* Contact Form */}
          <div className="contact-form-wrapper">
            <p className="contact-label">
              TELL ME ABOUT YOUR EVENT
            </p>

            {submitted ? (
              <div className="form-success">
                <CheckCircle2 size={35} />

                <h3>Thank you for reaching out!</h3>

                <p>
                  Your message has been received in this demo interface.
                  Actual email submission will be connected when we build
                  the backend.
                </p>

                <button onClick={() => setSubmitted(false)}>
                  SEND ANOTHER MESSAGE
                </button>
              </div>
            ) : (
              <form
                className="contact-form"
                onSubmit={handleSubmit}
              >

                <div className="form-row">
                  <label>
                    YOUR NAME

                    <input
                      type="text"
                      name="name"
                      placeholder="Enter your name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    EMAIL ADDRESS

                    <input
                      type="email"
                      name="email"
                      placeholder="Enter your email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </label>
                </div>

                <label>
                  TYPE OF EVENT

                  <select
                    name="eventType"
                    value={formData.eventType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select an event</option>
                    <option value="Wedding">Wedding</option>
                    <option value="Engagement">Engagement</option>
                    <option value="Birthday">Birthday</option>
                    <option value="Corporate Event">
                      Corporate Event
                    </option>
                    <option value="Portrait">Portrait</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label>
                  YOUR MESSAGE

                  <textarea
                    name="message"
                    rows="4"
                    placeholder="Tell me a little about your plans..."
                    value={formData.message}
                    onChange={handleChange}
                    required
                  />
                </label>

                <button
                  type="submit"
                  className="contact-submit"
                >
                  SEND ENQUIRY
                  <Send size={17} />
                </button>

              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="contact-bottom">
          <span>GSR PHOTOGRAPHY</span>
          <span>WHERE FLEETING MOMENTS STAY STILL.</span>
        </div>

      </div>
    </section>
  )
}

export default Contact
