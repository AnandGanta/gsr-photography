
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Camera,
  LayoutDashboard,
  Images,
  Upload,
  Settings,
  LogOut,
  Menu,
  X,
  ImagePlus,
  Eye,
  FolderOpen,
  TrendingUp,
  Trash2,
  Plus,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const categories = ['Wedding', 'Events', 'Portraits', 'Nature', 'Other']

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

function AdminDashboard() {
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = sessionStorage.getItem('gsrAdminActiveTab')
    const validTabs = ['Overview', 'Gallery', 'Upload Photos', 'Settings']

    return validTabs.includes(savedTab) ? savedTab : 'Overview'
  })

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [photos, setPhotos] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('Wedding')
  const [uploadMessage, setUploadMessage] = useState('')
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [previewImageUrl, setPreviewImageUrl] = useState('')
  const [previewImageLoading, setPreviewImageLoading] = useState(false)
  const [previewImageError, setPreviewImageError] = useState('')
  const [galleryLoading, setGalleryLoading] = useState(false)
  const [galleryError, setGalleryError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [deletingPhotoId, setDeletingPhotoId] = useState(null)

  // Authentication headers.
  const getAuthHeaders = () => {
    const idToken = sessionStorage.getItem('gsrGoogleIdToken')
    const driveAccessToken = sessionStorage.getItem(
      'gsrGoogleDriveAccessToken'
    )

    if (!idToken || !driveAccessToken) {
      sessionStorage.removeItem('gsrAdminAuthenticated')
      sessionStorage.removeItem('gsrGoogleIdToken')
      sessionStorage.removeItem('gsrGoogleDriveAccessToken')

      navigate('/admin', { replace: true })

      throw new Error(
        'Your Google session is missing or expired. Please sign in again.'
      )
    }

    return {
      Authorization: `Bearer ${idToken}`,
      'X-Google-Drive-Token': driveAccessToken,
    }
  }

  // High-resolution thumbnail URL for gallery cards.
  const getPhotoUrl = (photo) => {
    return `https://drive.google.com/thumbnail?id=${photo.id}&sz=w1600`
  }

  // Photos belonging to the selected preview category.
  const previewCategoryPhotos = selectedPhoto
    ? photos.filter(
        (photo) => photo.category === selectedPhoto.category
      )
    : []

  // Navigate between photographs.
  const navigatePreview = (direction) => {
    if (previewCategoryPhotos.length < 2 || !selectedPhoto) return

    const currentIndex = previewCategoryPhotos.findIndex(
      (photo) => photo.id === selectedPhoto.id
    )

    if (currentIndex === -1) return

    const nextIndex =
      (currentIndex + direction + previewCategoryPhotos.length) %
      previewCategoryPhotos.length

    setSelectedPhoto(previewCategoryPhotos[nextIndex])
  }

  // Remember the current dashboard tab after refresh.
  useEffect(() => {
    sessionStorage.setItem('gsrAdminActiveTab', activeTab)
  }, [activeTab])

  // Fetch original image bytes directly from Google Drive.
  useEffect(() => {
    if (!selectedPhoto) {
      setPreviewImageUrl('')
      setPreviewImageError('')
      setPreviewImageLoading(false)
      return
    }

    const controller = new AbortController()
    let objectUrl = ''

    const loadOriginalImage = async () => {
      setPreviewImageUrl('')
      setPreviewImageError('')
      setPreviewImageLoading(true)

      try {
        const driveAccessToken = sessionStorage.getItem(
          'gsrGoogleDriveAccessToken'
        )

        if (!driveAccessToken) {
          throw new Error(
            'Google Drive session expired. Please sign in again.'
          )
        }

        const response = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
            selectedPhoto.id
          )}?alt=media`,
          {
            headers: {
              Authorization: `Bearer ${driveAccessToken}`,
            },
            signal: controller.signal,
          }
        )

        if (!response.ok) {
          throw new Error(
            `Google Drive could not load the original image (${response.status}).`
          )
        }

        const imageBlob = await response.blob()

        if (!imageBlob.type.startsWith('image/')) {
          throw new Error(
            'The file returned by Google Drive is not a supported image.'
          )
        }

        objectUrl = URL.createObjectURL(imageBlob)
        setPreviewImageUrl(objectUrl)
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Original image preview failed:', error)

          setPreviewImageError(
            error.message || 'Unable to load the original photograph.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setPreviewImageLoading(false)
        }
      }
    }

    loadOriginalImage()

    return () => {
      controller.abort()

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [selectedPhoto])

  // Keyboard navigation.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!selectedPhoto) return

      if (event.key === 'Escape') {
        setSelectedPhoto(null)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        navigatePreview(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        navigatePreview(1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedPhoto, photos])

  // Load all category galleries from Google Drive.
  useEffect(() => {
    if (activeTab !== 'Gallery') return

    let cancelled = false

    const loadPhotos = async () => {
      setGalleryLoading(true)
      setGalleryError('')

      try {
        const headers = getAuthHeaders()

        const responses = await Promise.all(
          categories.map(async (category) => {
            const response = await fetch(
              `${API_BASE_URL}/api/photos?category=${encodeURIComponent(category)}`,
              { headers }
            )

            const data = await response.json()

            if (!response.ok) {
              throw new Error(
                data.message ||
                  `Unable to load ${category} photos.`
              )
            }

            return (data.photos || []).map((photo) => ({
              ...photo,
              url: getPhotoUrl(photo),
            }))
          })
        )

        if (!cancelled) {
          setPhotos(responses.flat())
        }
      } catch (error) {
        if (!cancelled) {
          setGalleryError(
            error.message || 'Unable to load photographs.'
          )
        }
      } finally {
        if (!cancelled) {
          setGalleryLoading(false)
        }
      }
    }

    loadPhotos()

    return () => {
      cancelled = true
    }
  }, [activeTab])

  // Logout.
  const handleLogout = () => {
    sessionStorage.removeItem('gsrAdminAuthenticated')
    sessionStorage.removeItem('gsrGoogleIdToken')
    sessionStorage.removeItem('gsrGoogleDriveAccessToken')
    sessionStorage.removeItem('gsrAdminActiveTab')

    navigate('/admin', { replace: true })
  }

  // Upload photographs to Google Drive.
  const handleFileUpload = async (event) => {
    const input = event.target
    const files = Array.from(input.files || [])

    const imageFiles = files.filter((file) =>
      file.type.startsWith('image/')
    )

    if (imageFiles.length === 0) {
      setUploadMessage('Please select valid image files.')
      input.value = ''
      return
    }

    if (imageFiles.length > 20) {
      setUploadMessage(
        'You can upload a maximum of 20 photos at a time.'
      )
      input.value = ''
      return
    }

    const oversized = imageFiles.find(
      (file) => file.size > 15 * 1024 * 1024
    )

    if (oversized) {
      setUploadMessage(
        `${oversized.name} exceeds the 15 MB file limit.`
      )
      input.value = ''
      return
    }

    setIsUploading(true)

    setUploadMessage(
      `Uploading ${imageFiles.length} photo(s) to Google Drive...`
    )

    try {
      const formData = new FormData()

      formData.append('category', selectedCategory)

      imageFiles.forEach((file) => {
        formData.append('photos', file)
      })

      const response = await fetch(
        `${API_BASE_URL}/api/photos/upload`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: formData,
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Photo upload failed.'
        )
      }

      const uploadedPhotos = (data.photos || []).map(
        (photo) => ({
          ...photo,
          url: getPhotoUrl(photo),
        })
      )

      setPhotos((previous) => [
        ...uploadedPhotos,
        ...previous.filter(
          (photo) =>
            !uploadedPhotos.some(
              (uploaded) => uploaded.id === photo.id
            )
        ),
      ])

      setUploadMessage(
        data.message || 'Photos uploaded successfully.'
      )
    } catch (error) {
      setUploadMessage(
        error.message || 'Unable to upload photographs.'
      )
    } finally {
      setIsUploading(false)
      input.value = ''
    }
  }

  // Delete photographs from Google Drive.
  const deletePhoto = async (id) => {
    const photo = photos.find((item) => item.id === id)

    if (!photo) return

    const confirmed = window.confirm(
      `Delete "${photo.name}" from Google Drive?`
    )

    if (!confirmed) return

    setDeletingPhotoId(id)

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/photos/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to delete photograph.'
        )
      }

      setPhotos((previous) =>
        previous.filter((item) => item.id !== id)
      )

      if (selectedPhoto?.id === id) {
        setSelectedPhoto(null)
      }

      setUploadMessage(
        data.message || 'Photograph deleted successfully.'
      )
    } catch (error) {
      setGalleryError(
        error.message || 'Unable to delete photograph.'
      )
    } finally {
      setDeletingPhotoId(null)
    }
  }

  // Handle image loading failures in gallery thumbnails.
  const handleImageError = (event, photo) => {
    const image = event.currentTarget

    const fallbackUrl =
      `https://drive.google.com/uc?export=view&id=${photo.id}`

    if (image.src !== fallbackUrl) {
      image.src = fallbackUrl
    } else {
      image.style.display = 'none'
    }
  }

  // Dashboard navigation.
  const navigation = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Gallery', icon: Images },
    { name: 'Upload Photos', icon: Upload },
    { name: 'Settings', icon: Settings },
  ]

  // Dashboard statistics.
  const stats = [
    {
      title: 'Total Photos',
      value: photos.length,
      description: 'Photos added in this session',
      icon: Images,
    },
    {
      title: 'Gallery Categories',
      value: new Set(
        photos.map((photo) => photo.category)
      ).size,
      description: 'Categories containing photos',
      icon: FolderOpen,
    },
    {
      title: 'Portfolio Views',
      value: '—',
      description: 'Analytics coming soon',
      icon: Eye,
    },
  ]

  return (
    <div className="min-h-screen bg-[#090909] text-white flex">

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#111111] border-r border-white/10 flex flex-col transition-transform duration-300 ${
          sidebarOpen
            ? 'translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-20 px-6 flex items-center justify-between border-b border-white/10">

          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center">
              <Camera className="text-amber-400" size={21} />
            </div>

            <div>
              <h1 className="font-semibold tracking-widest text-sm">
                GSR <span className="text-amber-400">PHOTO</span>
              </h1>

              <p className="text-[10px] text-gray-500 tracking-wider">
                ADMIN PANEL
              </p>
            </div>
          </Link>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-400"
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        {/* Navigation */}
        <div className="px-4 py-7">
          <p className="text-[10px] uppercase tracking-[0.2em] text-gray-600 px-3 mb-4">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.name

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActiveTab(item.name)
                    setSidebarOpen(false)
                    setUploadMessage('')
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-colors ${
                    isActive
                      ? 'bg-amber-400/10 text-amber-400 border border-amber-400/20'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Sidebar bottom */}
        <div className="mt-auto p-4 border-t border-white/10 space-y-2">

          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-gray-400 hover:text-white hover:bg-white/5"
          >
            <Eye size={18} />
            View Website
          </Link>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-red-400 hover:bg-red-400/10 transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0">

        {/* Header */}
        <header className="h-20 border-b border-white/10 flex items-center justify-between px-5 sm:px-8">

          <div className="flex items-center gap-4">

            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-400 hover:text-white"
              aria-label="Open sidebar"
            >
              <Menu size={23} />
            </button>

            <div>
              <p className="text-xs text-gray-500">
                GSR Photography / Admin
              </p>

              <h2 className="text-lg font-semibold mt-1">
                {activeTab}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">

            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium">Shalem Raju</p>
              <p className="text-xs text-gray-500">Administrator</p>
            </div>

            <div className="w-10 h-10 rounded-full bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400 font-semibold">
              S
            </div>
          </div>
        </header>

        {/* Dashboard pages */}
        <div className="p-5 sm:p-8 max-w-7xl mx-auto">

          {/* OVERVIEW */}
          {activeTab === 'Overview' && (
            <>
              <div className="mb-8">
                <p className="text-gray-400 text-sm">
                  Welcome to your photography workspace.
                </p>

                <h1 className="text-2xl sm:text-3xl font-semibold mt-2">
                  Good to see you, Shalem.
                </h1>
              </div>

              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-10">

                {stats.map((stat) => {
                  const Icon = stat.icon

                  return (
                    <div
                      key={stat.title}
                      className="bg-[#141414] border border-white/10 rounded-2xl p-6"
                    >
                      <div className="flex justify-between items-center mb-5">
                        <p className="text-sm text-gray-400">
                          {stat.title}
                        </p>

                        <div className="w-10 h-10 rounded-xl bg-amber-400/10 flex items-center justify-center">
                          <Icon size={19} className="text-amber-400" />
                        </div>
                      </div>

                      <h3 className="text-3xl font-semibold">
                        {stat.value}
                      </h3>

                      <p className="text-xs text-gray-500 mt-2">
                        {stat.description}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="bg-[#141414] border border-white/10 rounded-2xl p-6 sm:p-8">

                <div className="flex items-center gap-3 mb-5">
                  <TrendingUp className="text-amber-400" size={21} />

                  <h3 className="font-semibold text-lg">
                    Quick Actions
                  </h3>
                </div>

                <p className="text-sm text-gray-500 mb-6">
                  Manage your photography portfolio from one place.
                </p>

                <div className="flex flex-wrap gap-3">

                  <button
                    onClick={() => setActiveTab('Upload Photos')}
                    className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-semibold px-5 py-3 rounded-xl text-sm transition-colors"
                  >
                    <Upload size={17} />
                    Upload Photos
                  </button>

                  <button
                    onClick={() => setActiveTab('Gallery')}
                    className="flex items-center gap-2 border border-white/10 hover:bg-white/5 px-5 py-3 rounded-xl text-sm transition-colors"
                  >
                    <Images size={17} />
                    Manage Gallery
                  </button>
                </div>
              </div>
            </>
          )}

          {/* GALLERY */}
          {activeTab === 'Gallery' && (
            <>
              <div className="flex flex-wrap justify-between items-center gap-4 mb-7">

                <div>
                  <h3 className="text-xl font-semibold">
                    Your Photographs
                  </h3>

                  <p className="text-gray-500 text-sm mt-1">
                    {photos.length} photograph(s) in this session
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab('Upload Photos')}
                  className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-semibold px-4 py-3 rounded-xl text-sm"
                >
                  <Plus size={17} />
                  Add Photos
                </button>
              </div>

              {galleryError && (
                <p
                  role="alert"
                  className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-xl p-4 mb-5"
                >
                  {galleryError}
                </p>
              )}

              {galleryLoading ? (
                <div className="bg-[#141414] border border-white/10 rounded-2xl p-12 text-center text-gray-400">
                  Loading photographs from Google Drive...
                </div>
              ) : photos.length === 0 ? (
                <div className="bg-[#141414] border border-white/10 rounded-2xl p-12 text-center">

                  <Images size={42} className="text-amber-400 mx-auto mb-4" />

                  <h3 className="text-xl font-semibold mb-2">
                    Your gallery is empty
                  </h3>

                  <p className="text-gray-500 text-sm mb-6">
                    Start by adding your favourite photographs.
                  </p>

                  <button
                    onClick={() => setActiveTab('Upload Photos')}
                    className="bg-amber-400 hover:bg-amber-300 text-black font-semibold px-5 py-3 rounded-xl text-sm"
                  >
                    Upload Your First Photo
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="bg-[#141414] border border-white/10 rounded-2xl overflow-hidden group"
                    >

                      {/* High-resolution gallery thumbnail */}
                      <button
                        type="button"
                        onClick={() => setSelectedPhoto(photo)}
                        className="relative w-full h-56 overflow-hidden cursor-zoom-in"
                        aria-label={`Preview ${photo.name}`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.name}
                          loading="lazy"
                          decoding="async"
                          onError={(event) =>
                            handleImageError(event, photo)
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                          <ZoomIn
                            size={30}
                            className="text-white opacity-0 group-hover:opacity-100 transition-opacity"
                          />
                        </div>
                      </button>

                      <div className="p-4">

                        <p className="text-sm font-medium truncate">
                          {photo.name}
                        </p>

                        <div className="flex justify-between items-center mt-3">

                          <span className="text-xs text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full">
                            {photo.category}
                          </span>

                          <button
                            onClick={() => deletePhoto(photo.id)}
                            disabled={deletingPhotoId === photo.id}
                            className="text-red-400 hover:bg-red-400/10 disabled:opacity-40 p-2 rounded-lg"
                            aria-label={`Delete ${photo.name}`}
                            title="Delete photo from Google Drive"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* UPLOAD PHOTOS */}
          {activeTab === 'Upload Photos' && (
            <>
              <div className="mb-7">
                <h3 className="text-xl font-semibold">
                  Add New Photographs
                </h3>

                <p className="text-gray-500 text-sm mt-1">
                  Select photographs and organize them into categories.
                </p>
              </div>

              <div className="bg-[#141414] border border-white/10 rounded-2xl p-6 sm:p-9">

                <label className="block text-sm text-gray-300 mb-3">
                  Select Gallery Category
                </label>

                <select
                  value={selectedCategory}
                  onChange={(event) =>
                    setSelectedCategory(event.target.value)
                  }
                  className="w-full sm:max-w-xs bg-[#0c0c0c] border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-amber-400/60 mb-7"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                <label
                  htmlFor="photo-upload"
                  className="flex flex-col items-center justify-center border-2 border-dashed border-white/15 hover:border-amber-400/50 rounded-2xl p-10 sm:p-14 text-center cursor-pointer transition-colors"
                >
                  <div className="w-16 h-16 rounded-2xl bg-amber-400/10 flex items-center justify-center mb-5">
                    <ImagePlus size={30} className="text-amber-400" />
                  </div>

                  <h4 className="text-lg font-semibold mb-2">
                    Choose your photographs
                  </h4>

                  <p className="text-gray-500 text-sm mb-4">
                    Select one or multiple image files from your device.
                  </p>

                  <span className="bg-amber-400 hover:bg-amber-300 text-black font-semibold px-5 py-3 rounded-xl text-sm">
                    {isUploading ? 'Uploading...' : 'Browse Images'}
                  </span>

                  <p className="text-xs text-gray-600 mt-5">
                    Supported formats depend on your browser's image support.
                  </p>

                  <input
                    id="photo-upload"
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={isUploading}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {uploadMessage && (
                  <p className="text-sm text-amber-400 mt-5" role="status">
                    {isUploading ? 'Uploading...' : uploadMessage}
                  </p>
                )}

                <div className="flex flex-wrap justify-between items-center gap-4 mt-8">

                  <p className="text-xs text-gray-500">
                    Photos are stored in your GSR Photography Google Drive folders.
                  </p>

                  {photos.length > 0 && (
                    <button
                      onClick={() => setActiveTab('Gallery')}
                      className="flex items-center gap-2 border border-white/10 hover:bg-white/5 px-4 py-3 rounded-xl text-sm"
                    >
                      <Images size={17} />
                      View Gallery
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {/* SETTINGS */}
          {activeTab === 'Settings' && (
            <div className="bg-[#141414] border border-white/10 rounded-2xl p-8 text-center">

              <Settings size={40} className="text-amber-400 mx-auto mb-4" />

              <h3 className="text-xl font-semibold mb-2">
                Admin Settings
              </h3>

              <p className="text-gray-500 text-sm">
                Account and portfolio settings will be available here later.
              </p>
            </div>
          )}

        </div>
      </main>

      {/* FULL-SCREEN IMAGE PREVIEW */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
          onClick={() => setSelectedPhoto(null)}
          role="presentation"
        >

          {/* Close button */}
          <button
            type="button"
            onClick={() => setSelectedPhoto(null)}
            className="absolute top-5 right-5 z-30 text-white hover:text-amber-400 bg-white/10 hover:bg-white/20 rounded-full p-3 transition-colors"
            aria-label="Close preview"
            title="Close preview (Escape)"
          >
            <X size={27} />
          </button>

          {/* Image area: 80% of viewport */}
          <div
            className="w-[80vw] h-[80vh] flex items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative w-full h-full flex items-center justify-center">

              {/* Previous photo */}
              <button
                type="button"
                onClick={() => navigatePreview(-1)}
                disabled={previewCategoryPhotos.length < 2}
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 rounded-full bg-black/70 hover:bg-amber-400 hover:text-black disabled:opacity-30 disabled:cursor-not-allowed text-white p-3 sm:p-4 transition-colors"
                aria-label="Previous photo"
                title="Previous photo (Left arrow)"
              >
                <ChevronLeft size={30} />
              </button>

              {/* Original-resolution image */}
              {previewImageLoading ? (
                <div className="text-gray-300 text-sm">
                  Loading original photograph...
                </div>
              ) : previewImageError ? (
                <div className="max-w-md text-center px-6">
                  <p className="text-red-400 text-sm">
                    {previewImageError}
                  </p>

                  <p className="text-gray-500 text-xs mt-2">
                    Close the preview and sign in again if your Drive session has expired.
                  </p>
                </div>
              ) : previewImageUrl ? (
                <img
                  key={selectedPhoto.id}
                  src={previewImageUrl}
                  alt={selectedPhoto.name}
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-2xl"
                />
              ) : null}

              {/* Next photo */}
              <button
                type="button"
                onClick={() => navigatePreview(1)}
                disabled={previewCategoryPhotos.length < 2}
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 rounded-full bg-black/70 hover:bg-amber-400 hover:text-black disabled:opacity-30 disabled:cursor-not-allowed text-white p-3 sm:p-4 transition-colors"
                aria-label="Next photo"
                title="Next photo (Right arrow)"
              >
                <ChevronRight size={30} />
              </button>
            </div>
          </div>

          {/* Photo information */}
          <div
            className="absolute bottom-4 left-0 right-0 text-center px-4"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="text-white font-medium text-base">
              {selectedPhoto.name}
            </h3>

            <p className="text-amber-400 text-sm mt-1">
              {selectedPhoto.category}
            </p>

            <p className="text-gray-400 text-xs mt-1">
              {previewCategoryPhotos.findIndex(
                (photo) => photo.id === selectedPhoto.id
              ) + 1}
              {' / '}
              {previewCategoryPhotos.length}
            </p>

            <p className="text-gray-500 text-xs mt-1">
              Use ← / → to navigate · Escape to close
            </p>
          </div>
        </div>
      )}

    </div>
  )
}

export default AdminDashboard
