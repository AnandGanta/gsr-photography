
import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  Image as ImageIcon,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

const categories = [
  'All',
  'Wedding',
  'Events',
  'Portraits',
  'Nature',
  'Other',
]

function Gallery({ searchQuery = '', onSearchChange }) {
  const [photos, setPhotos] = useState([])
  const [activeCategory, setActiveCategory] = useState('All')
  const [selectedPhotoId, setSelectedPhotoId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [galleryError, setGalleryError] = useState('')

  // Generate a high-resolution Google Drive thumbnail.
  const getThumbnailUrl = (photo) => {
    return `https://drive.google.com/thumbnail?id=${photo.id}&sz=w1600`
  }

  // Public image URL for the lightbox.
  const getFullImageUrl = (photo) => {
    return `https://drive.google.com/uc?export=view&id=${photo.id}`
  }

  // Load photographs from the public API.
  useEffect(() => {
    const controller = new AbortController()

    const loadPhotos = async () => {
      setLoading(true)
      setGalleryError('')

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/photos/public`,
          {
            signal: controller.signal,
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.message || 'Unable to load photographs.'
          )
        }

        const formattedPhotos = (data.photos || []).map(
          (photo, index) => ({
            ...photo,
            title: photo.name.replace(/\.[^/.]+$/, ''),
            description: `A moment captured in ${photo.category}.`,
            image: getThumbnailUrl(photo),
            fullImage: getFullImageUrl(photo),
            size: index % 3 === 0 ? 'large' : 'small',
            tags: [
              photo.name,
              photo.category,
              photo.name.replace(/\.[^/.]+$/, ''),
            ],
          })
        )

        setPhotos(formattedPhotos)
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Public gallery error:', error)
          setGalleryError(
            error.message || 'Unable to load photographs.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadPhotos()

    return () => controller.abort()
  }, [])

  // Filter photographs by category and search query.
  const filteredPhotos = photos.filter((photo) => {
    const matchesCategory =
      activeCategory === 'All' ||
      photo.category === activeCategory

    const searchableText = [
      photo.title,
      photo.name,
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
    (photo) => photo.id === selectedPhotoId
  )

  const selectedPhoto =
    selectedIndex >= 0 ? filteredPhotos[selectedIndex] : null

  const closeLightbox = () => setSelectedPhotoId(null)

  const showPrevious = () => {
    if (selectedIndex > 0) {
      setSelectedPhotoId(
        filteredPhotos[selectedIndex - 1].id
      )
    }
  }

  const showNext = () => {
    if (selectedIndex < filteredPhotos.length - 1) {
      setSelectedPhotoId(
        filteredPhotos[selectedIndex + 1].id
      )
    }
  }

  // Keyboard controls for lightbox.
  useEffect(() => {
    if (!selectedPhoto) return

    const handleKeyDown = (event) => {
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
    onSearchChange?.('')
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

        {/* Category filters */}
        <div className="gallery-filters">
          {categories.map((category) => (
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

        {/* Search results */}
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

        {/* Gallery content */}
        <div className="gallery-grid">

          {loading ? (
            <div className="gallery-empty">
              <ImageIcon size={30} />
              <h3>Loading photographs...</h3>
              <p>Fetching the latest collection from GSR Photography.</p>
            </div>
          ) : galleryError ? (
            <div className="gallery-empty">
              <ImageIcon size={30} />
              <h3>Unable to load gallery</h3>
              <p>{galleryError}</p>

              <button
                type="button"
                onClick={() => window.location.reload()}
              >
                TRY AGAIN
              </button>
            </div>
          ) : filteredPhotos.length > 0 ? (
            filteredPhotos.map((photo, index) => (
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
                      decoding="async"
                      onError={(event) => {
                        const image = event.currentTarget

                        if (!image.dataset.fallbackTried) {
                          image.dataset.fallbackTried = 'true'
                          image.src = photo.fullImage
                        } else {
                          image.style.display = 'none'
                        }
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
                    {String(index + 1).padStart(2, '0')}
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

      {/* PHOTO LIGHTBOX */}
      {selectedPhoto && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Photograph preview"
          onClick={(event) => {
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
              src={selectedPhoto.fullImage}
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
