import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Image as ImageIcon,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const API_KEY = import.meta.env.VITE_GOOGLE_DRIVE_API_KEY

const ROOT_FOLDER_ID = '18YWVAzG-A0cWMk4WDhGJ3XbJrne034X2'

const categories = [
  'All',
  'Wedding',
  'Events',
  'Portraits',
  'Nature',
  'Other',
]

const DRIVE_API = 'https://www.googleapis.com/drive/v3/files'

// Fetch files from Google Drive
async function listDriveFiles(query) {
  const params = new URLSearchParams({
    key: API_KEY,
    q: query,
    pageSize: '1000',
    orderBy: 'createdTime desc',
    fields: 'nextPageToken,files(id,name,mimeType,createdTime)',
  })

  let results = []
  let pageToken = ''

  do {
    if (pageToken) {
      params.set('pageToken', pageToken)
    }

    const response = await fetch(`${DRIVE_API}?${params}`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.error?.message || 'Google Drive request failed.'
      )
    }

    results = [...results, ...(data.files || [])]
    pageToken = data.nextPageToken || ''
  } while (pageToken)

  return results
}

function Gallery({ searchQuery = '', onSearchChange }) {
  const [photos, setPhotos] = useState([])
  const [activeCategory, setActiveCategory] = useState('All')
  const [selectedPhotoId, setSelectedPhotoId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [galleryError, setGalleryError] = useState('')

  // Load photographs from Google Drive
  useEffect(() => {
    let cancelled = false

    const loadPhotos = async () => {
      if (!API_KEY) {
        setGalleryError(
          'Google Drive API key is missing. Check your .env.local file.'
        )
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setGalleryError('')

        // Get category folders
        const folders = await listDriveFiles(
          `'${ROOT_FOLDER_ID}' in parents and trashed = false and mimeType = 'application/vnd.google-apps.folder'`
        )

        const categoryFolders = categories
          .filter(category => category !== 'All')
          .map(category => ({
            name: category,
            folder: folders.find(folder => folder.name === category),
          }))
          .filter(item => item.folder)

        // Get photographs from each category
        const photoGroups = await Promise.all(
          categoryFolders.map(async ({ name, folder }) => {
            const files = await listDriveFiles(
              `'${folder.id}' in parents and trashed = false`
            )

            return files
              .filter(file => file.mimeType?.startsWith('image/'))
              .map(file => ({
                ...file,
                title: file.name.replace(/\.[^/.]+$/, ''),
                category: name,
                description: `A moment captured in ${name}.`,
                image: `https://drive.google.com/thumbnail?id=${file.id}&sz=w1600`,
                fullImage: `https://drive.google.com/thumbnail?id=${file.id}&sz=w2560`,
              }))
          })
        )

        if (!cancelled) {
          const allPhotos = photoGroups
            .flat()
            .sort(
              (a, b) =>
                new Date(b.createdTime || 0) -
                new Date(a.createdTime || 0)
            )

          setPhotos(allPhotos)
        }
      } catch (error) {
        console.error('Google Drive gallery error:', error)

        if (!cancelled) {
          setGalleryError(error.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadPhotos()

    return () => {
      cancelled = true
    }
  }, [])

  // Search and category filtering
  const filteredPhotos = useMemo(() => {
    return photos.filter(photo => {
      const matchesCategory =
        activeCategory === 'All' ||
        photo.category === activeCategory

      const searchableText = [
        photo.title,
        photo.name,
        photo.category,
        photo.description,
      ]
        .join(' ')
        .toLowerCase()

      const matchesSearch = searchableText.includes(
        searchQuery.trim().toLowerCase()
      )

      return matchesCategory && matchesSearch
    })
  }, [photos, activeCategory, searchQuery])

  // Lightbox navigation
  const selectedIndex = filteredPhotos.findIndex(
    photo => photo.id === selectedPhotoId
  )

  const selectedPhoto =
    selectedIndex >= 0 ? filteredPhotos[selectedIndex] : null

  const closeLightbox = useCallback(() => {
    setSelectedPhotoId(null)
  }, [])

  const showPrevious = useCallback(() => {
    if (selectedIndex > 0) {
      setSelectedPhotoId(filteredPhotos[selectedIndex - 1].id)
    }
  }, [selectedIndex, filteredPhotos])

  const showNext = useCallback(() => {
    if (selectedIndex < filteredPhotos.length - 1) {
      setSelectedPhotoId(filteredPhotos[selectedIndex + 1].id)
    }
  }, [selectedIndex, filteredPhotos])

  // Keyboard navigation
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
  }, [selectedPhoto, closeLightbox, showPrevious, showNext])

  // Clear search and category filters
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

        {/* Search results information */}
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

        {/* Gallery grid */}
        <div className="gallery-grid">
          {loading ? (
            <div className="gallery-empty">
              <ImageIcon size={30} />
              <h3>Loading photographs...</h3>
              <p>
                Fetching the latest collection from GSR Photography.
              </p>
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
                className={`gallery-card ${index % 3 === 0 ? 'large' : 'small'}`}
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

        {/* Gallery footer */}
        <div className="gallery-footer">
          <p>MORE STORIES. MORE MEMORIES. MORE MOMENTS.</p>

          <a href="#contact">
            BOOK A PHOTOSHOOT
            <ArrowUpRight size={16} />
          </a>
        </div>
      </section>

      {/* Fullscreen lightbox */}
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