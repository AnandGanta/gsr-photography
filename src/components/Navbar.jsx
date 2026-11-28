
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, Search, ArrowUpRight } from 'lucide-react'

const searchSuggestions = [
  'Weddings',
  'Wedding Stories',
  'Wedding Moments',
  'Bride',
  'Groom',
  'Ceremony',
  'Traditional',
  'Events',
  'Celebration',
  'Birthday',
  'Party',
  'Portraits',
  'Portrait Stories',
  'Portrait',
  'Individual',
  'Outdoor',
  'People',
]

function Navbar({ searchQuery, onSearchChange }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [navTheme, setNavTheme] = useState('light')

  const location = useLocation()
  const navigate = useNavigate()

  const suggestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    if (!query) return []

    return searchSuggestions
      .filter(item => item.toLowerCase().startsWith(query))
      .slice(0, 6)
  }, [searchQuery])

  useEffect(() => {
    const sections = document.querySelectorAll('[data-nav-theme]')

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)

        if (visible.length) {
          setNavTheme(visible[0].target.dataset.navTheme)
        }
      },
      {
        threshold: [0.2, 0.4, 0.6],
        rootMargin: '-85px 0px 0px 0px',
      }
    )

    sections.forEach(section => observer.observe(section))

    return () => observer.disconnect()
  }, [location.pathname])

  const closeMenu = () => setMenuOpen(false)

  const scrollToSection = (sectionId) => {
    closeMenu()

    const scroll = () => {
      const section = document.getElementById(sectionId)

      section?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }

    if (location.pathname !== '/') {
      navigate('/')
      window.setTimeout(scroll, 150)
    } else {
      scroll()
    }
  }

  const submitSearch = (event) => {
    event.preventDefault()
    scrollToSection('work')
  }

  const selectSuggestion = (suggestion) => {
    onSearchChange(suggestion)
    scrollToSection('work')
  }

  const toggleSearch = () => {
    setSearchOpen(previous => !previous)
    setMenuOpen(false)
  }

  return (
    <header className={`site-header ${navTheme}`}>
      <nav className="navbar">
        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(previous => !previous)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <button
          type="button"
          className="brand"
          onClick={() => scrollToSection('home')}
        >
          <span>GSR.</span>
          <small>PHOTOGRAPHY</small>
        </button>

        <div className="desktop-nav">
          <button type="button" onClick={() => scrollToSection('work')}>
            WORK
          </button>

          <button type="button" onClick={() => scrollToSection('about')}>
            ABOUT
          </button>

          <button type="button" onClick={() => scrollToSection('contact')}>
            CONTACT
          </button>

          <button
            type="button"
            className="collab-link"
            onClick={() => scrollToSection('contact')}
          >
            COLLABORATE <ArrowUpRight size={13} />
          </button>

          <Link to="/admin" className="admin-nav-link">
            ADMIN LOGIN
          </Link>
        </div>

        <div className={`nav-search-area ${searchOpen ? 'open' : ''}`}>
          {searchOpen && (
            <form
              className="nav-search-form"
              onSubmit={submitSearch}
            >
              <input
                type="text"
                className="nav-search-input"
                placeholder="Search photographs..."
                value={searchQuery}
                onChange={event => onSearchChange(event.target.value)}
                autoFocus
                autoComplete="off"
                aria-label="Search photographs"
              />

              {suggestions.length > 0 && (
                <div className="search-suggestions">
                  <p className="suggestion-heading">SUGGESTIONS</p>

                  {suggestions.map(suggestion => (
                    <button
                      type="button"
                      className="suggestion-item"
                      key={suggestion}
                      onClick={() => selectSuggestion(suggestion)}
                    >
                      <Search size={14} />
                      <span>{suggestion}</span>
                    </button>
                  ))}
                </div>
              )}
            </form>
          )}

          <button
            type="button"
            className="nav-search"
            onClick={toggleSearch}
            aria-label={searchOpen ? 'Close search' : 'Open search'}
          >
            {searchOpen ? <X size={20} /> : <Search size={20} />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="mobile-menu">
          <button type="button" onClick={() => scrollToSection('home')}>
            HOME
          </button>

          <button type="button" onClick={() => scrollToSection('work')}>
            PORTFOLIO
          </button>

          <button type="button" onClick={() => scrollToSection('about')}>
            ABOUT
          </button>

          <button type="button" onClick={() => scrollToSection('contact')}>
            CONTACT
          </button>

          <button type="button" onClick={() => scrollToSection('contact')}>
            COLLABORATE
          </button>

          <div className="mobile-menu-divider" />

          <Link to="/admin" onClick={closeMenu}>
            ADMIN LOGIN
          </Link>
        </div>
      )}
    </header>
  )
}

export default Navbar
