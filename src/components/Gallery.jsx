
import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  Image as ImageIcon,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const photos = [
  {
    id: 1,
    title: 'Wedding Stories',
    category: 'Weddings',
    description: 'Love, traditions and timeless emotions',
    tags: ['bride', 'groom', 'ceremony', 'wedding'],
    image: `${import.meta.env.BASE_URL}images/wedding-1.jpg`,
    size: 'large',
  },
  {
    id: 2,
    title: 'Celebration',
    category: 'Events',
    description: 'The moments that bring us together',
    tags: ['birthday', 'party', 'celebration', 'event'],
    image: `${import.meta.env.BASE_URL}images/event-1.jpg`,
    size: 'small',
  },
  {
    id: 3,
    title: 'Portrait Stories',
    category: 'Portraits',
    description: 'Personalities captured naturally',
    tags: ['portrait', 'individual', 'outdoor', 'people'],
    image: `${import.meta.env.BASE_URL}images/portrait-1.jpg`,
    size: 'small',
  },
  {
    id: 4,
    title: 'Wedding Moments',
    category: 'Weddings',
    description: 'Every detail has a story',
    tags: ['wedding', 'bride', 'groom', 'traditional'],
    image: `${import.meta.env.BASE_URL}images/wedding-2.jpg`,
    size: 'large',
  },
]

const categories = ['All', 'Weddings', 'Events', 'Portraits']

function Gallery({ searchQuery = '', onSearchChange }) {
  const [activeCategory, setActiveCategory] = useState('All')
  const [selectedPhotoId, setSelectedPhotoId] = useState(null)

  const filteredPhotos = photos.filter(photo => {
    const matchesCategory =
      activeCategory === 'All' || photo.category === activeCategory

    const searchableText = [
      photo.title,
      photo.category,
      photo.description,
      ...photo.tags,
    ]
      .join(' ')
      .toLowerCase()

    const matchesSearch = searchableText.includes(
      searchQuery.trim().toLowerCase()
    )

    return matchesCategory && matchesSearch
  })

  const selectedIndex = filteredPhotos.findIndex(
    photo => photo.id === selectedPhotoId
  )

  const selectedPhoto =
    selectedIndex >= 0 ? filteredPhotos[selectedIndex] : null

  const closeLightbox = () => setSelectedPhotoId(null)

  const showPrevious = () => {
    if (selectedIndex > 0) {
      setSelectedPhotoId(filteredPhotos[selectedIndex - 1].id)
    }
  }

  const showNext = () => {
    if (selectedIndex < filteredPhotos.length - 1) {
      setSelectedPhotoId(filteredPhotos[selectedIndex + 1].id)
    }
  }

  useEffect(() => {
    if (!selectedPhoto) return

    const handleKeyDown = event => {
      if (event.key === 'Escape') closeLightbox()
      if (event.key === 'ArrowLeft') showPrevious()
      if (event.key === 'ArrowRight') showNext()
    }

    window.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [selectedPhotoId, selectedIndex])

  const clearFilters = () => {
    onSearchChange('')
    setActiveCategory('All')
  }

  return (
    <>
      <section
        className="gallery-section"
        id="work"
        data-nav-theme="light"
      >
        <div className="gallery-header">
          <div>
            <p className="section-eyebrow">
              01 / A CURATED COLLECTION
            </p>

            <h2>
              Selected <em>Photography.</em>
            </h2>

            <p className="gallery-intro">
              Every photograph holds a story. Explore moments captured
              through my lens.
            </p>
          </div>

          <span className="gallery-count">
            {String(filteredPhotos.length).padStart(2, '0')} SELECTED WORKS
          </span>
        </div>

        <div className="gallery-filters">
          {categories.map(category => (
            <button
              key={category}
              type="button"
              className={
                activeCategory === category
                  ? 'filter-button active'
                  : 'filter-button'
              }
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="gallery-results-info">
          <span>
            {filteredPhotos.length} photograph
            {filteredPhotos.length !== 1 ? 's' : ''} found
          </span>

          {(searchQuery || activeCategory !== 'All') && (
            <button
              type="button"
              className="gallery-reset"
              onClick={clearFilters}
            >
              CLEAR FILTERS
            </button>
          )}
        </div>

        <div className="gallery-grid">
          {filteredPhotos.length > 0 ? (
            filteredPhotos.map(photo => (
              <article
                className={`gallery-card ${photo.size}`}
                key={photo.id}
              >
                <div className="gallery-image">
                  <button
                    type="button"
                    className="gallery-image-trigger"
                    onClick={() => setSelectedPhotoId(photo.id)}
                    aria-label={`View ${photo.title} in full screen`}
                  >
                    <div className="gallery-placeholder">
                      <ImageIcon size={25} />
                      <span>GSR PHOTOGRAPHY</span>
                    </div>

                    <img
                      src={photo.image}
                      alt={photo.title}
                      loading="lazy"
                      onError={event => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />

                    <div className="gallery-overlay">
                      <span>{photo.category}</span>
                      <ArrowUpRight size={23} />
                    </div>
                  </button>
                </div>

                <div className="gallery-card-info">
                  <div>
                    <h3>{photo.title}</h3>
                    <p>{photo.description}</p>
                  </div>

                  <span>
                    {String(photo.id).padStart(2, '0')}
                  </span>
                </div>
              </article>
            ))
          ) : (
            <div className="gallery-empty">
              <Search size={30} />

              <h3>No photographs found</h3>

              <p>
                Try another keyword or select a different category.
              </p>

              <button type="button" onClick={clearFilters}>
                CLEAR ALL FILTERS
              </button>
            </div>
          )}
        </div>

        <div className="gallery-footer">
          <p>MORE STORIES. MORE MEMORIES. MORE MOMENTS.</p>

          <a href="#contact">
            BOOK A PHOTOSHOOT
            <ArrowUpRight size={16} />
          </a>
        </div>
      </section>

      {selectedPhoto && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Photograph preview"
          onClick={event => {
            if (event.target === event.currentTarget) {
              closeLightbox()
            }
          }}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={closeLightbox}
            aria-label="Close preview"
          >
            <X size={25} />
          </button>

          <button
            type="button"
            className="lightbox-arrow lightbox-previous"
            onClick={showPrevious}
            disabled={selectedIndex === 0}
            aria-label="Previous photograph"
          >
            <ChevronLeft size={30} />
          </button>

          <div className="lightbox-content">
            <img
              src={selectedPhoto.image}
              alt={selectedPhoto.title}
              className="lightbox-image"
            />

            <div className="lightbox-caption">
              <div>
                <span>{selectedPhoto.category}</span>
                <h3>{selectedPhoto.title}</h3>
                <p>{selectedPhoto.description}</p>
              </div>

              <span className="lightbox-counter">
                {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                {String(filteredPhotos.length).padStart(2, '0')}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="lightbox-arrow lightbox-next"
            onClick={showNext}
            disabled={selectedIndex === filteredPhotos.length - 1}
            aria-label="Next photograph"
          >
            <ChevronRight size={30} />
          </button>
        </div>
      )}
    </>
  )
}

export default Gallery
