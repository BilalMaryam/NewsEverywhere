import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiSearch, FiMenu, FiX, FiUser, FiSettings, FiLogOut, FiChevronDown } from 'react-icons/fi'
import { authService } from '../../services/api'
import './Header.css'

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [user, setUser] = useState(null)
  const navigate = useNavigate()
  const profileRef = useRef(null)

  const categories = [
    { name: 'World', slug: 'world' },
    { name: 'Politics', slug: 'politics' },
    { name: 'Business', slug: 'business' },
    { name: 'Technology', slug: 'technology' },
    { name: 'Sports', slug: 'sports' },
    { name: 'Entertainment', slug: 'entertainment' },
    { name: 'Science', slug: 'science' },
    { name: 'Health', slug: 'health' }
  ]

  useEffect(() => {
    // Check if user is logged in
    const currentUser = authService.getCurrentUser()
    setUser(currentUser)

    // Listen for auth changes (login/logout)
    const handleAuthChange = () => {
      setUser(authService.getCurrentUser())
    }
    window.addEventListener('storage', handleAuthChange)
    window.addEventListener('authChange', handleAuthChange)
    
    return () => {
      window.removeEventListener('storage', handleAuthChange)
      window.removeEventListener('authChange', handleAuthChange)
    }
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`)
      setSearchQuery('')
    }
  }

  const handleLogout = () => {
    authService.logout()
    setUser(null)
    setIsProfileOpen(false)
  }

  return (
    <header className="header">
      <div className="header-top">
        <div className="container header-top-content">
          <span className="current-date">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </span>
          <div className="header-actions">
            {user ? (
              <div className="profile-menu" ref={profileRef}>
                <button 
                  className="profile-trigger"
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                >
                  <div className="profile-avatar">
                    {user.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <span className="profile-name">{user.name}</span>
                  <FiChevronDown className={`profile-arrow ${isProfileOpen ? 'rotated' : ''}`} />
                </button>
                {isProfileOpen && (
                  <div className="profile-dropdown">
                    <div className="profile-dropdown-header">
                      <div className="profile-avatar-large">
                        {user.name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <div className="profile-info">
                        <span className="profile-info-name">{user.name}</span>
                        <span className="profile-info-email">{user.email}</span>
                      </div>
                    </div>
                    <div className="profile-dropdown-divider"></div>
                    <Link 
                      to="/profile" 
                      className="profile-dropdown-item"
                      onClick={() => setIsProfileOpen(false)}
                    >
                      <FiSettings /> Account Settings
                    </Link>
                    {user.role === 'admin' && (
                      <Link 
                        to="/admin" 
                        className="profile-dropdown-item"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <FiUser /> Admin Dashboard
                      </Link>
                    )}
                    <div className="profile-dropdown-divider"></div>
                    <button 
                      className="profile-dropdown-item profile-logout"
                      onClick={handleLogout}
                    >
                      <FiLogOut /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="auth-link">
                <FiUser /> Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
      
      <div className="header-main">
        <div className="container header-main-content">
          <button 
            className="menu-toggle"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <FiX /> : <FiMenu />}
          </button>
          
          <Link to="/" className="logo">
            <span className="logo-icon">N</span>
            <span className="logo-text">NewsEverywhere</span>
          </Link>
          
          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Search news..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
            <button type="submit" className="search-btn" aria-label="Search">
              <FiSearch />
            </button>
          </form>
        </div>
      </div>
      
      <nav className={`nav ${isMenuOpen ? 'nav--open' : ''}`}>
        <div className="container">
          <ul className="nav-list">
            {categories.map((category) => (
              <li key={category.slug} className="nav-item">
                <Link 
                  to={`/category/${category.slug}`}
                  className="nav-link"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  )
}

export default Header












