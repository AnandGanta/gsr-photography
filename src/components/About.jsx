
import { ArrowUpRight, Camera, Heart, Eye, Aperture } from 'lucide-react'

const specialties = [
  {
    icon: Heart,
    title: 'Wedding Photography',
    description:
      'Capturing genuine emotions, beautiful traditions and unforgettable celebrations.',
  },
  {
    icon: Camera,
    title: 'Event Photography',
    description:
      'Preserving the energy, people and moments that make every event special.',
  },
  {
    icon: Eye,
    title: 'Portrait Photography',
    description:
      'Creating natural portraits that reflect personality and individuality.',
  },
]

function About() {
  return (
    <section
      className="about-section"
      id="about"
      data-nav-theme="light"
    >
      <div className="about-container">
        <div className="about-heading">
          <p className="section-eyebrow">
            02 / THE PERSON BEHIND THE LENS
          </p>

          <h2>
            More than a photograph.
            <br />
            <em>A feeling that lasts.</em>
          </h2>
        </div>

        <div className="about-main">
          <div className="about-image-wrapper">
            <img
              src={`${import.meta.env.BASE_URL}images/photographer.jpg`}
              alt="Ganta Shalem Raju, photographer"
              onError={event => {
                event.currentTarget.style.display = 'none'
              }}
            />

            <div className="about-image-caption">
              <Aperture size={17} />
              <span>GSR PHOTOGRAPHY</span>
            </div>
          </div>

          <div className="about-content">
            <p className="about-small-heading">
              HELLO, I'M SHALEM RAJU
            </p>

            <h3>
              I believe every moment has a story worth preserving.
            </h3>

            <p>
              Photography, to me, is more than capturing an image.
              It is about noticing the little details, understanding
              emotions and preserving moments that become memories.
            </p>

            <p>
              Through my lens, I aim to tell genuine stories —
              from the joy of weddings and celebrations to the
              personality and beauty of individual portraits.
            </p>

            <p>
              My approach is simple: capture naturally, create
              thoughtfully and deliver photographs that people
              can revisit for years to come.
            </p>

            <a href="#contact" className="about-contact-link">
              LET'S CREATE SOMETHING MEANINGFUL
              <ArrowUpRight size={17} />
            </a>
          </div>
        </div>

        <div className="about-specialties">
          <div className="specialties-heading">
            <p className="section-eyebrow">WHAT I DO</p>
            <h3>My Creative Focus.</h3>
          </div>

          <div className="specialties-grid">
            {specialties.map((item, index) => {
              const Icon = item.icon

              return (
                <article className="specialty-card" key={item.title}>
                  <span className="specialty-number">
                    0{index + 1}
                  </span>

                  <Icon size={25} strokeWidth={1.4} />

                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </article>
              )
            })}
          </div>
        </div>

        <div className="about-quote">
          <span>THE GSR PHILOSOPHY</span>

          <h3>
            "Where fleeting moments
            <em> stay still.</em>"
          </h3>
        </div>
      </div>
    </section>
  )
}

export default About
