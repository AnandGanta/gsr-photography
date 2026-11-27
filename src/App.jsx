
import { useState } from 'react'

import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Gallery from './components/Gallery'
import About from './components/About'
import Contact from './components/Contact'

function App() {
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

export default App
