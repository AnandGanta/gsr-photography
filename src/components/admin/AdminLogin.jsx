
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Camera,
  LockKeyhole,
  ArrowLeft,
  ShieldCheck,
  HardDrive,
} from 'lucide-react'

const GOOGLE_CLIENT_ID =
  '139119998061-6h78df4ia6erq8teevv4mqci5852g9of.apps.googleusercontent.com'

const GOOGLE_DRIVE_SCOPE =
  'https://www.googleapis.com/auth/drive openid email'

function AdminLogin() {
  const navigate = useNavigate()
  const googleButtonRef = useRef(null)
  const driveTokenClientRef = useRef(null)

  const [message, setMessage] = useState('')
  const [isGoogleAuthenticated, setIsGoogleAuthenticated] = useState(false)
  const [isConnectingDrive, setIsConnectingDrive] = useState(false)

  useEffect(() => {
    let active = true

    // Capture the previous Drive token before clearing the old session.
    const previousDriveToken = sessionStorage.getItem(
      'gsrGoogleDriveAccessToken'
    )

    // Clear any existing GSR admin session.
    sessionStorage.removeItem('gsrAdminAuthenticated')
    sessionStorage.removeItem('gsrGoogleIdToken')
    sessionStorage.removeItem('gsrGoogleDriveAccessToken')

    const initializeGoogleServices = () => {
      if (
        !active ||
        !window.google?.accounts?.id ||
        !window.google?.accounts?.oauth2 ||
        !googleButtonRef.current
      ) {
        return
      }

      // Disable automatic selection of the previous Google account.
      window.google.accounts.id.disableAutoSelect()

      // Revoke the previous Drive token when possible.
      if (previousDriveToken) {
        window.google.accounts.oauth2.revoke(
          previousDriveToken,
          () => {
            console.log('Previous Google Drive access token revoked.')
          }
        )
      }

      // Step 1: Authenticate the administrator.
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,

        callback: (response) => {
          if (!active) return

          if (!response?.credential) {
            setMessage('Google sign-in failed. Please try again.')
            return
          }

          sessionStorage.setItem(
            'gsrGoogleIdToken',
            response.credential
          )

          sessionStorage.setItem(
            'gsrAdminAuthenticated',
            'true'
          )

          setMessage('')
          setIsGoogleAuthenticated(true)
        },
      })

      googleButtonRef.current.innerHTML = ''

      window.google.accounts.id.renderButton(
        googleButtonRef.current,
        {
          theme: 'filled_black',
          size: 'large',
          shape: 'rectangular',
          text: 'signin_with',
          width: 320,
          logo_alignment: 'left',
        }
      )

      // Step 2: Initialize Google Drive OAuth.
      driveTokenClientRef.current =
        window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: GOOGLE_DRIVE_SCOPE,
          include_granted_scopes: true,

          callback: (tokenResponse) => {
            if (!active) return

            setIsConnectingDrive(false)

            if (
              tokenResponse?.error ||
              !tokenResponse?.access_token
            ) {
              setMessage(
                tokenResponse?.error_description ||
                  'Google Drive authorization failed. Please try again.'
              )
              return
            }

            sessionStorage.setItem(
              'gsrGoogleDriveAccessToken',
              tokenResponse.access_token
            )

            navigate('/admin/dashboard', {
              replace: true,
            })
          },

          error_callback: (error) => {
            if (!active) return

            setIsConnectingDrive(false)

            setMessage(
              error?.message ||
                'Unable to connect to Google Drive. Please try again.'
            )
          },
        })
    }

    const existingScript = document.getElementById(
      'google-identity-services'
    )

    if (
      window.google?.accounts?.id &&
      window.google?.accounts?.oauth2
    ) {
      initializeGoogleServices()
    } else if (existingScript) {
      existingScript.addEventListener(
        'load',
        initializeGoogleServices
      )
    } else {
      const script = document.createElement('script')

      script.id = 'google-identity-services'
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true

      script.onload = initializeGoogleServices

      script.onerror = () => {
        if (active) {
          setMessage(
            'Unable to load Google Sign-In. Check your internet connection.'
          )
        }
      }

      document.head.appendChild(script)
    }

    return () => {
      active = false

      existingScript?.removeEventListener(
        'load',
        initializeGoogleServices
      )
    }
  }, [navigate])

  // Request fresh Google Drive authorization.
  const handleConnectGoogleDrive = () => {
    if (!driveTokenClientRef.current) {
      setMessage(
        'Google services are still loading. Please wait and try again.'
      )
      return
    }

    setMessage('')
    setIsConnectingDrive(true)

    // Always ask the user to select a Google account.
    driveTokenClientRef.current.requestAccessToken({
      prompt: 'select_account',
    })
  }

  // Clear the current GSR session.
  const handleLogoutCleanup = () => {
    sessionStorage.removeItem('gsrAdminAuthenticated')
    sessionStorage.removeItem('gsrGoogleIdToken')
    sessionStorage.removeItem('gsrGoogleDriveAccessToken')

    window.google?.accounts?.id?.disableAutoSelect()

    setIsGoogleAuthenticated(false)
    setIsConnectingDrive(false)
    setMessage('')
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center px-5 py-12 relative overflow-hidden">

      {/* Background decoration */}
      <div className="absolute top-[-150px] right-[-100px] w-96 h-96 bg-amber-500/10 rounded-full blur-[120px]" />

      <div className="absolute bottom-[-150px] left-[-100px] w-96 h-96 bg-amber-500/10 rounded-full blur-[120px]" />

      <div className="w-full max-w-md relative z-10">

        {/* Brand */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl border border-amber-400/30 bg-amber-400/10 mb-5">
            <Camera size={30} className="text-amber-400" />
          </div>

          <h1 className="text-3xl font-semibold tracking-[0.2em]">
            GSR <span className="text-amber-400">PHOTOGRAPHY</span>
          </h1>

          <p className="text-gray-500 text-sm mt-3 tracking-wide">
            WHERE FLEETING MOMENTS STAY STILL.
          </p>
        </div>

        {/* Login card */}
        <div className="bg-[#141414] border border-white/10 rounded-2xl p-7 sm:p-9 shadow-2xl">

          <div className="mb-8">
            <div className="flex items-center gap-2 text-amber-400 text-sm mb-3">
              <ShieldCheck size={17} />

              <span className="tracking-wider uppercase">
                Secure Admin Portal
              </span>
            </div>

            <h2 className="text-2xl font-semibold">
              Welcome back
            </h2>

            <p className="text-gray-500 text-sm mt-2">
              Sign in with the authorized Google account to manage your photography portfolio.
            </p>
          </div>

          {/* Authentication */}
          <div className="space-y-5">

            {!isGoogleAuthenticated ? (
              <>
                <div className="flex justify-center min-h-[44px]">
                  <div
                    ref={googleButtonRef}
                    className="flex justify-center"
                  />
                </div>

                <div className="flex items-center gap-2 justify-center text-gray-600 text-xs">
                  <LockKeyhole size={13} />
                  <span>Google administrator authentication</span>
                </div>
              </>
            ) : (
              <div className="space-y-4">

                <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-4">
                  <p className="text-green-400 text-sm font-medium">
                    Google account verified
                  </p>

                  <p className="text-gray-400 text-xs mt-1">
                    Now authorize Google Drive access to store your gallery photographs.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleConnectGoogleDrive}
                  disabled={isConnectingDrive}
                  className="w-full flex items-center justify-center gap-3 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-60 disabled:cursor-not-allowed text-black font-semibold py-3 px-4 transition-colors"
                >
                  <HardDrive size={18} />

                  {isConnectingDrive
                    ? 'Connecting to Google Drive...'
                    : 'Continue with Google Drive'}
                </button>

                <button
                  type="button"
                  onClick={handleLogoutCleanup}
                  className="w-full text-gray-500 hover:text-white text-xs transition-colors"
                >
                  Cancel and sign out
                </button>

              </div>
            )}

            {message && (
              <p
                role="alert"
                className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg p-3"
              >
                {message}
              </p>
            )}

            <p className="text-gray-600 text-xs text-center leading-relaxed">
              Only the authorized GSR Photography administrator account can manage gallery photographs.
            </p>

          </div>
        </div>

        {/* Back to website */}
        <div className="text-center mt-7">
          <Link
            to="/"
            onClick={handleLogoutCleanup}
            className="inline-flex items-center gap-2 text-gray-500 hover:text-amber-400 text-sm transition-colors"
          >
            <ArrowLeft size={16} />
            Back to Photography Website
          </Link>
        </div>

        <p className="text-center text-gray-700 text-xs mt-8">
          © {new Date().getFullYear()} GSR Photography. All rights reserved.
        </p>

      </div>
    </div>
  )
}

export default AdminLogin
