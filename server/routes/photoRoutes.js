
import { Router } from 'express'
import multer from 'multer'
import { Readable } from 'node:stream'
import { google } from 'googleapis'

import {
  getDriveClient,
  getRootFolderId,
} from '../config/googleDrive.js'

import verifyGoogleUser from '../middleware/verifyGoogleUser.js'

const router = Router()

const CATEGORIES = [
  'Wedding',
  'Events',
  'Portraits',
  'Nature',
  'Other',
]

const MAX_FILE_SIZE = 15 * 1024 * 1024

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 20,
  },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.startsWith('image/')) {
      return callback(new Error('Only image files are allowed.'))
    }

    callback(null, true)
  },
})

// Public read-only Google Drive client.
// Uses the service account only to list photographs.
// It is NOT used for uploads.
async function getPublicDriveClient() {
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error(
      'Google service account credentials are not configured.'
    )
  }

  const auth = new google.auth.GoogleAuth({
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    scopes: [
      'https://www.googleapis.com/auth/drive.readonly',
    ],
  })

  return google.drive({
    version: 'v3',
    auth,
  })
}

// Verify that the Drive access token belongs to the authorized admin.
async function getAuthenticatedDriveClient(req) {
  const accessToken = req.headers['x-google-drive-token']

  if (!accessToken) {
    const error = new Error('Google Drive access token is missing.')
    error.status = 401
    throw error
  }

  const auth = new google.auth.OAuth2()

  auth.setCredentials({
    access_token: accessToken,
  })

  const oauth2 = google.oauth2({
    version: 'v2',
    auth,
  })

  const response = await oauth2.userinfo.get()
  const email = response.data.email

  if (
    !email ||
    email.toLowerCase() !==
      process.env.GOOGLE_ADMIN_EMAIL?.toLowerCase()
  ) {
    const error = new Error(
      'This Google Drive account is not authorized.'
    )
    error.status = 403
    throw error
  }

  return getDriveClient(accessToken)
}

async function getCategoryFolderId(drive, category) {
  if (!CATEGORIES.includes(category)) {
    throw new Error('Invalid gallery category.')
  }

  const response = await drive.files.list({
    q: [
      `'${getRootFolderId()}' in parents`,
      `name = '${category}'`,
      "mimeType = 'application/vnd.google-apps.folder'",
      'trashed = false',
    ].join(' and '),
    fields: 'files(id, name)',
    pageSize: 10,
  })

  const folder = response.data.files?.[0]

  if (!folder) {
    throw new Error(`Google Drive folder not found: ${category}`)
  }

  return folder.id
}

// Reusable function to retrieve photographs from a category.
async function getPhotosFromCategory(drive, category) {
  const folderId = await getCategoryFolderId(drive, category)

  const response = await drive.files.list({
    q: [
      `'${folderId}' in parents`,
      'trashed = false',
      "mimeType contains 'image/'",
    ].join(' and '),
    fields:
      'files(id, name, mimeType, webViewLink, thumbnailLink, createdTime)',
    orderBy: 'createdTime desc',
    pageSize: 100,
  })

  return (response.data.files || []).map((file) => ({
    id: file.id,
    name: file.name,
    category,
    mimeType: file.mimeType,
    webViewLink: file.webViewLink,
    thumbnailLink: file.thumbnailLink,
    imageUrl: `https://drive.google.com/uc?export=view&id=${file.id}`,
    createdTime: file.createdTime,
  }))
}

// ======================================================
// PUBLIC ROUTES
// These routes do not require administrator authentication.
// ======================================================

// GET /api/photos/public
// GET /api/photos/public?category=Wedding
router.get('/public', async (req, res) => {
  try {
    const { category } = req.query

    if (
      category &&
      !CATEGORIES.includes(category)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid gallery category.',
      })
    }

    const drive = await getPublicDriveClient()

    const categoriesToLoad = category
      ? [category]
      : CATEGORIES

    const results = await Promise.all(
      categoriesToLoad.map((item) =>
        getPhotosFromCategory(drive, item)
      )
    )

    const photos = results
      .flat()
      .sort(
        (a, b) =>
          new Date(b.createdTime || 0) -
          new Date(a.createdTime || 0)
      )

    return res.json({
      success: true,
      total: photos.length,
      categories: categoriesToLoad,
      photos,
    })
  } catch (error) {
    console.error('Public photo listing error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve public photographs.',
    })
  }
})

// ======================================================
// ADMIN ROUTES
// Everything below this middleware requires admin login.
// ======================================================

router.use(verifyGoogleUser)

// GET /api/photos?category=Wedding
router.get('/', async (req, res) => {
  try {
    const { category } = req.query

    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid gallery category.',
      })
    }

    const drive = await getAuthenticatedDriveClient(req)
    const photos = await getPhotosFromCategory(drive, category)

    return res.json({
      success: true,
      photos,
    })
  } catch (error) {
    console.error('Photo listing error:', error.message)

    return res.status(error.status || 500).json({
      success: false,
      message: error.status
        ? error.message
        : 'Unable to retrieve photographs.',
    })
  }
})

// POST /api/photos/upload
router.post(
  '/upload',
  (req, res, next) => {
    upload.array('photos', 20)(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message,
        })
      }

      next()
    })
  },
  async (req, res) => {
    const uploadedFileIds = []
    let drive

    try {
      const { category } = req.body

      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid gallery category.',
        })
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please select at least one photograph.',
        })
      }

      drive = await getAuthenticatedDriveClient(req)

      const folderId = await getCategoryFolderId(drive, category)
      const uploadedPhotos = []

      for (const file of req.files) {
        const response = await drive.files.create({
          requestBody: {
            name: file.originalname,
            parents: [folderId],
            mimeType: file.mimetype,
          },
          media: {
            mimeType: file.mimetype,
            body: Readable.from(file.buffer),
          },
          fields:
            'id, name, mimeType, webViewLink, thumbnailLink, createdTime',
        })

        const uploadedFile = response.data
        uploadedFileIds.push(uploadedFile.id)

        // Portfolio photographs are intended to be publicly viewable.
        await drive.permissions.create({
          fileId: uploadedFile.id,
          requestBody: {
            type: 'anyone',
            role: 'reader',
          },
        })

        uploadedPhotos.push({
          id: uploadedFile.id,
          name: uploadedFile.name,
          category,
          mimeType: uploadedFile.mimeType,
          webViewLink: uploadedFile.webViewLink,
          thumbnailLink: uploadedFile.thumbnailLink,
          imageUrl: `https://drive.google.com/uc?export=view&id=${uploadedFile.id}`,
          createdTime: uploadedFile.createdTime,
        })
      }

      return res.status(201).json({
        success: true,
        message: `${uploadedPhotos.length} photograph(s) uploaded successfully.`,
        photos: uploadedPhotos,
      })
    } catch (error) {
      console.error('Photo upload error:', error.message)

      // Remove partially uploaded files if the operation fails.
      if (drive && uploadedFileIds.length > 0) {
        try {
          await Promise.all(
            uploadedFileIds.map((fileId) =>
              drive.files.delete({ fileId })
            )
          )
        } catch (cleanupError) {
          console.error(
            'Upload cleanup error:',
            cleanupError.message
          )
        }
      }

      return res.status(error.status || 500).json({
        success: false,
        message: error.status
          ? error.message
          : 'Unable to upload photographs to Google Drive.',
      })
    }
  }
)

// DELETE /api/photos/:fileId
router.delete('/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params
    const drive = await getAuthenticatedDriveClient(req)

    const fileResponse = await drive.files.get({
      fileId,
      fields: 'id, name, parents, mimeType',
    })

    const file = fileResponse.data

    const allowedFolderIds = await Promise.all(
      CATEGORIES.map((category) =>
        getCategoryFolderId(drive, category)
      )
    )

    if (
      !file.parents ||
      !file.parents.some((parentId) =>
        allowedFolderIds.includes(parentId)
      )
    ) {
      return res.status(403).json({
        success: false,
        message: 'This photograph does not belong to the GSR gallery.',
      })
    }

    await drive.files.delete({ fileId })

    return res.json({
      success: true,
      message: 'Photograph deleted successfully.',
    })
  } catch (error) {
    console.error('Photo deletion error:', error.message)

    return res.status(error.status || 500).json({
      success: false,
      message: error.status
        ? error.message
        : 'Unable to delete photograph.',
    })
  }
})

export default router
