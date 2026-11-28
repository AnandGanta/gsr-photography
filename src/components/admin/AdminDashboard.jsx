
import { useEffect, useState, useCallback, useMemo } from 'react'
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

// Public Google Drive gallery configuration.
const DRIVE_API_KEY = import.meta.env.VITE_GOOGLE_DRIVE_API_KEY
const ROOT_FOLDER_ID = '18YWVAzG-A0cWMk4WDhGJ3XbJrne034X2'
const DRIVE_API = 'https://www.googleapis.com/drive/v3/files'

// Retrieve all files from a Google Drive folder.
async function listDriveFiles(query) {
  if (!DRIVE_API_KEY) {
    throw new Error('Google Drive API key is missing. Check your .env.local file.')
  }

  const files = []
  let pageToken = ''

  do {
    const params = new URLSearchParams({
      key: DRIVE_API_KEY,
      q: query,
      pageSize: '1000',
      orderBy: 'createdTime desc',
      fields: 'nextPageToken,files(id,name,mimeType,createdTime)',
    })

    if (pageToken) {
      params.set('pageToken', pageToken)
    }

    const response = await fetch(`${DRIVE_API}?${params}`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.error?.message || 'Unable to retrieve Google Drive files.'
      )
    }

    files.push(...(data.files || []))
    pageToken = data.nextPageToken || ''
  } while (pageToken)

  return files
}

// Upload one photograph directly to Google Drive using resumable upload.
async function uploadFileToDrive(file, folderId, accessToken) {
  const startResponse = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,createdTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Upload-Content-Type': file.type,
        'X-Upload-Content-Length': String(file.size),
      },
      body: JSON.stringify({
        name: file.name,
        mimeType: file.type,
        parents: [folderId],
      }),
    }
  )

  if (!startResponse.ok) {
    const error = await startResponse.json().catch(() => ({}))
    throw new Error(
      error.error?.message || `Could not start upload: ${file.name}`
    )
  }

  const uploadUrl = startResponse.headers.get('Location')

  if (!uploadUrl) {
    throw new Error('Google Drive did not return an upload URL.')
  }

  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
    },
    body: file,
  })

  const uploadedPhoto = await uploadResponse.json().catch(() => ({}))

  if (!uploadResponse.ok) {
    throw new Error(
      uploadedPhoto.error?.message ||
      `Failed to upload ${file.name}.`
    )
  }

  return uploadedPhoto
}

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
  const [galleryCategory, setGalleryCategory] = useState('All')

  const [uploadMessage, setUploadMessage] = useState('')
  const [selectedPhoto, setSelectedPhoto] = useState(null)

  const [previewImageUrl, setPreviewImageUrl] = useState('')
  const [previewImageLoading, setPreviewImageLoading] = useState(false)
  const [previewImageError, setPreviewImageError] = useState('')

  const [galleryLoading, setGalleryLoading] = useState(false)
  const [galleryError, setGalleryError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [deletingPhotoId, setDeletingPhotoId] = useState(null)

  // Google Drive thumbnail URL.
  const getPhotoUrl = (photo) =>
    `https://drive.google.com/thumbnail?id=${photo.id}&sz=w1600`

  // Filter admin gallery photographs by category.
  const filteredGalleryPhotos =
    galleryCategory === 'All'
      ? photos
      : photos.filter((photo) => photo.category === galleryCategory)

  // Photos in the selected preview category.
  const previewCategoryPhotos = useMemo(() => {
    return selectedPhoto
      ? photos.filter(
          (photo) => photo.category === selectedPhoto.category
        )
      : []
  }, [photos, selectedPhoto])

  // Navigate between photographs.
  const navigatePreview = useCallback((direction) => {
    if (previewCategoryPhotos.length < 2 || !selectedPhoto) return

    const currentIndex = previewCategoryPhotos.findIndex(
      (photo) => photo.id === selectedPhoto.id
    )

    if (currentIndex === -1) return

    const nextIndex =
      (currentIndex + direction + previewCategoryPhotos.length) %
      previewCategoryPhotos.length

    setSelectedPhoto(previewCategoryPhotos[nextIndex])
  }, [previewCategoryPhotos, selectedPhoto])

  // Remember the selected dashboard tab.
  useEffect(() => {
    sessionStorage.setItem('gsrAdminActiveTab', activeTab)
  }, [activeTab])

  // Load original image bytes directly from Google Drive.
  useEffect(() => {
    // No selected photo means there is no preview to load.
    if (!selectedPhoto) return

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
  }, [selectedPhoto, navigatePreview])

  // Load all category galleries directly from Google Drive.
  useEffect(() => {
    if (activeTab !== 'Gallery') return

    let cancelled = false

    const loadPhotos = async () => {
      setGalleryLoading(true)
      setGalleryError('')

      try {
        const folders = await listDriveFiles(
          `'${ROOT_FOLDER_ID}' in parents and trashed = false and mimeType = 'application/vnd.google-apps.folder'`
        )

        const folderMap = new Map(
          folders.map((folder) => [folder.name, folder.id])
        )

        const responses = await Promise.all(
          categories.map(async (category) => {
            const folderId = folderMap.get(category)

            if (!folderId) {
              console.warn(`Google Drive folder not found: ${category}`)
              return []
            }

            const files = await listDriveFiles(
              `'${folderId}' in parents and trashed = false`
            )

            return files
              .filter((file) => file.mimeType?.startsWith('image/'))
              .map((file) => ({
                ...file,
                category,
                url: getPhotoUrl(file),
              }))
          })
        )

        if (!cancelled) {
          const allPhotos = responses.flat()
          setPhotos(allPhotos)

          console.log(
            `Loaded ${allPhotos.length} photographs directly from Google Drive.`
          )
        }
      } catch (error) {
        console.error('Google Drive gallery loading failed:', error)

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

  // Upload photographs directly to Google Drive.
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

    const accessToken = sessionStorage.getItem(
      'gsrGoogleDriveAccessToken'
    )

    if (!accessToken) {
      setUploadMessage(
        'Your Google session has expired. Please sign in again.'
      )
      input.value = ''
      navigate('/admin', { replace: true })
      return
    }

    setIsUploading(true)

    try {
      setUploadMessage('Finding Google Drive category folder...')

      const folders = await listDriveFiles(
        `'${ROOT_FOLDER_ID}' in parents and trashed = false and mimeType = 'application/vnd.google-apps.folder'`
      )

      const categoryFolder = folders.find(
        (folder) => folder.name === selectedCategory
      )

      if (!categoryFolder) {
        throw new Error(
          `The ${selectedCategory} folder was not found in Google Drive.`
        )
      }

      let uploadedCount = 0

      for (let index = 0; index < imageFiles.length; index++) {
        const file = imageFiles[index]

        setUploadMessage(
          `Uploading ${index + 1} of ${imageFiles.length}: ${file.name}`
        )

        const uploadedPhoto = await uploadFileToDrive(
          file,
          categoryFolder.id,
          accessToken
        )

        const photo = {
          ...uploadedPhoto,
          category: selectedCategory,
          url: getPhotoUrl(uploadedPhoto),
        }

        uploadedCount += 1

        setPhotos((previous) => [
          photo,
          ...previous.filter(
            (item) => item.id !== photo.id
          ),
        ])
      }

      setUploadMessage(
        `Successfully uploaded ${uploadedCount} photograph(s) to ${selectedCategory}.`
      )
    } catch (error) {
      console.error('Google Drive upload failed:', error)

      setUploadMessage(
        error.message || 'Unable to upload photographs.'
      )
    } finally {
      setIsUploading(false)
      input.value = ''
    }
  }

  // Delete photographs directly from Google Drive.
  const deletePhoto = async (id) => {
    const photo = photos.find((item) => item.id === id)

    if (!photo) return

    const confirmed = window.confirm(
      `Delete "${photo.name}" from Google Drive?`
    )

    if (!confirmed) return

    setDeletingPhotoId(id)

    try {
      const driveAccessToken = sessionStorage.getItem(
        'gsrGoogleDriveAccessToken'
      )

      if (!driveAccessToken) {
        throw new Error(
          'Your Google session has expired. Please sign in again.'
        )
      }

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${driveAccessToken}`,
          },
        }
      )

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(
          data.error?.message || 'Unable to delete photograph.'
        )
      }

      setPhotos((previous) =>
        previous.filter((item) => item.id !== id)
      )

      if (selectedPhoto?.id === id) {
        setSelectedPhoto(null)
      }

      setUploadMessage('Photograph deleted successfully.')
    } catch (error) {
      console.error('Google Drive deletion failed:', error)

      setGalleryError(
        error.message || 'Unable to delete photograph.'
      )
    } finally {
      setDeletingPhotoId(null)
    }
  }

  // Handle thumbnail loading failures.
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
      description: 'Photos loaded from Google Drive',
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
                    {photos.length} photograph(s) in Google Drive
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

              {/* Gallery category filters */}
              <div className="flex flex-wrap gap-3 mb-7">
                {['All', ...categories].map((category) => {
                  const isActive = galleryCategory === category

                  const count =
                    category === 'All'
                      ? photos.length
                      : photos.filter(
                          (photo) => photo.category === category
                        ).length

                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setGalleryCategory(category)}
                      className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors border ${
                        isActive
                          ? 'bg-amber-400 text-black border-amber-400'
                          : 'bg-[#141414] text-gray-400 border-white/10 hover:border-amber-400/50 hover:text-white'
                      }`}
                    >
                      {category}
                      <span className="ml-2 text-xs opacity-70">
                        {count}
                      </span>
                    </button>
                  )
                })}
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
              ) : filteredGalleryPhotos.length === 0 ? (
                <div className="bg-[#141414] border border-white/10 rounded-2xl p-12 text-center">
                  <Images size={42} className="text-amber-400 mx-auto mb-4" />

                  <h3 className="text-xl font-semibold mb-2">
                    No photographs in this category
                  </h3>

                  <p className="text-gray-500 text-sm">
                    Upload photographs or select another category.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredGalleryPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      className="bg-[#141414] border border-white/10 rounded-2xl overflow-hidden group"
                    >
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
                    {uploadMessage}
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
          <button
            type="button"
            onClick={() => setSelectedPhoto(null)}
            className="absolute top-5 right-5 z-30 text-white hover:text-amber-400 bg-white/10 hover:bg-white/20 rounded-full p-3 transition-colors"
            aria-label="Close preview"
            title="Close preview (Escape)"
          >
            <X size={27} />
          </button>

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
