
import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Gallery from './components/Gallery'
import About from './components/About'
import Contact from './components/Contact'

import AdminLogin from './components/admin/AdminLogin'
import AdminDashboard from './components/admin/AdminDashboard'

function Portfolio() {
  const [searchQuery, setSearchQuery] = useState('')

  return (
    <>
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main>
        <Hero />

        <Gallery
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <About />
        <Contact />
      </main>
    </>
  )
}

function ProtectedRoute({ children }) {
  const isAuthenticated =
    sessionStorage.getItem('gsrAdminAuthenticated') === 'true'

  return isAuthenticated
    ? children
    : <Navigate to="/admin" replace />
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Portfolio />} />
      <Route path="/admin" element={<AdminLogin />} />

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
