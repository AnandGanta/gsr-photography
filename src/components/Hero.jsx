
import { ArrowUpRight, Camera } from 'lucide-react'

function Hero() {
  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  return (
    <section
      className="hero hero-fullscreen"
      id="home"
      data-nav-theme="dark"
    >
      <div className="hero-background">
        <img
          src={`${import.meta.env.BASE_URL}images/photographer.jpg`}
          alt="Ganta Shalem Raju - Photographer"
          onError={event => {
            event.currentTarget.style.display = 'none'
          }}
        />
      </div>

      <div className="hero-overlay"></div>

      <div className="hero-content">
        <p className="eyebrow hero-animate delay-1">
          <Camera size={16} />
          PHOTOGRAPHER & VISUAL STORYTELLER
        </p>

        <h1 className="hero-animate delay-2">
          Ganta
          <br />
          <em>Shalem Raju.</em>
        </h1>

        <h2 className="hero-tagline hero-animate delay-3">
          Where fleeting moments stay still.
        </h2>

        <p className="hero-description hero-animate delay-4">
          I capture genuine emotions, meaningful celebrations, and beautiful
          stories through my lens. Every photograph is an opportunity to
          preserve a moment that deserves to last forever.
        </p>

        <div className="hero-specialties hero-animate delay-4">
          <span>WEDDINGS</span>
          <span>EVENTS</span>
          <span>PORTRAITS</span>
        </div>

        <div className="hero-buttons hero-animate delay-5">
          <a
            href="#work"
            className="primary-btn"
            onClick={event => {
              event.preventDefault()
              scrollToSection('work')
            }}
          >
            EXPLORE MY WORK
            <ArrowUpRight size={17} />
          </a>

          <a
            href="#contact"
            className="secondary-btn"
            onClick={event => {
              event.preventDefault()
              scrollToSection('contact')
            }}
          >
            LET'S CONNECT
          </a>
        </div>

        <p className="hero-name hero-animate delay-5">
          GSR PHOTOGRAPHY — INDIA
        </p>
      </div>

      <div className="hero-bottom-caption">
        <span>BEHIND THE LENS</span>
        <span>GANTA SHALEM RAJU</span>
      </div>
    </section>
  )
}

export default Hero
