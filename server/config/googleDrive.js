import { google } from 'googleapis'

/**
 * Creates a Google Drive client using the signed-in
 * administrator's OAuth access token.
 */
export const getDriveClient = (accessToken) => {
  if (!accessToken || typeof accessToken !== 'string') {
    throw new Error('Google Drive access token is required.')
  }

  const auth = new google.auth.OAuth2()

  auth.setCredentials({
    access_token: accessToken,
  })

  return google.drive({
    version: 'v3',
    auth,
  })
}

export const getRootFolderId = () => {
  const folderId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID

  if (!folderId) {
    throw new Error('Google Drive root folder ID is not configured.')
  }

  return folderId
}