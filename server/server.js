
import 'dotenv/config'

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'

import authRoutes from './routes/authRoutes.js'
import uploadRoutes from './routes/uploadRoutes.js'
import photoRoutes from './routes/photoRoutes.js'

const app = express()

// Security middleware
app.use(helmet())

// CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'https://anandganta.github.io',
]

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header, such as local health checks.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }

      return callback(new Error('Origin not allowed by CORS'))
    },
  })
)

// Request parsing
app.use(express.json({ limit: '1mb' }))

// Health check
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'GSR Photography API is running!',
  })
})

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/photos', photoRoutes)

// Not found handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found.',
  })
})

// Error handler
app.use((error, req, res, next) => {
  console.error('API error:', error.message)

  if (res.headersSent) {
    return next(error)
  }

  res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'Internal server error.',
  })
})

// Start backend without MongoDB
const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`GSR Photography server running on port ${PORT}`)
  console.log('MongoDB connection is disabled.')
  console.log('Google Drive photo API is registered.')
})
