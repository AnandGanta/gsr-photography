
import { OAuth2Client } from 'google-auth-library'

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)

const verifyGoogleUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Google authentication token is required.',
      })
    }

    const idToken = authHeader.substring(7).trim()

    if (!idToken) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is empty.',
      })
    }

    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_ADMIN_EMAIL) {
      return res.status(500).json({
        success: false,
        message: 'Google authentication is not configured.',
      })
    }

    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    })

    const payload = ticket.getPayload()

    if (
      !payload ||
      !payload.email ||
      payload.email.toLowerCase() !==
        process.env.GOOGLE_ADMIN_EMAIL.toLowerCase() ||
      payload.email_verified !== true
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to manage this gallery.',
      })
    }

    req.admin = {
      email: payload.email,
      googleId: payload.sub,
    }

    next()
  } catch (error) {
    console.error('Google authentication failed:', error.message)

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired Google authentication token.',
    })
  }
}

export default verifyGoogleUser
