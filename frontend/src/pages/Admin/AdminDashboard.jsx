import { useState } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { 
  FiHome, FiFileText, FiUsers, FiGrid, FiSettings, 
  FiLogOut, FiMenu, FiX, FiPlus 
} from 'react-icons/fi'
import ArticlesList from './ArticlesList'
import ArticleEditor from './ArticleEditor'
import CategoriesList from './CategoriesList'
import UsersList from './UsersList'
import './AdminDashboard.css'

const AdminDashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const location = useLocation()

  const navItems = [
    { path: '/admin', icon: FiHome, label: 'Dashboard', exact: true },
    { path: '/admin/articles', icon: FiFileText, label: 'Articles' },
    { path: '/admin/categories', icon: FiGrid, label: 'Categories' },
    { path: '/admin/users', icon: FiUsers, label: 'Users' },
    { path: '/admin/settings', icon: FiSettings, label: 'Settings' }
  ]

  const isActive = (path, exact = false) => {
    if (exact) return location.pathname === path
    return location.pathname.startsWith(path)
  }

  return (
    <div className={`admin-layout ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <Link to="/" className="admin-logo">
            <span className="admin-logo-icon">N</span>
            <span className="admin-logo-text">Admin</span>
          </Link>
          <button 
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <FiX /> : <FiMenu />}
          </button>
        </div>

        <nav className="admin-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`admin-nav-item ${isActive(item.path, item.exact) ? 'active' : ''}`}
            >
              <item.icon className="admin-nav-icon" />
              <span className="admin-nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/admin/articles/new" className="admin-new-article">
            <FiPlus /> New Article
          </Link>
          <button className="admin-logout">
            <FiLogOut /> Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <button 
            className="mobile-menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <FiMenu />
          </button>
          <h1 className="admin-page-title">
            {navItems.find(item => isActive(item.path, item.exact))?.label || 'Admin'}
          </h1>
        </header>

        <div className="admin-content">
          <Routes>
            <Route index element={<AdminHome />} />
            <Route path="articles" element={<ArticlesList />} />
            <Route path="articles/new" element={<ArticleEditor />} />
            <Route path="articles/:id/edit" element={<ArticleEditor />} />
            <Route path="categories" element={<CategoriesList />} />
            <Route path="users" element={<UsersList />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}

const AdminHome = () => {
  const stats = [
    { label: 'Total Articles', value: '1,234', change: '+12%' },
    { label: 'Total Views', value: '45.2K', change: '+8%' },
    { label: 'Active Users', value: '892', change: '+15%' },
    { label: 'Categories', value: '8', change: '0%' }
  ]

  return (
    <div className="admin-home">
      <div className="admin-stats">
        {stats.map((stat) => (
          <div key={stat.label} className="admin-stat-card">
            <h3 className="admin-stat-value">{stat.value}</h3>
            <p className="admin-stat-label">{stat.label}</p>
            <span className={`admin-stat-change ${stat.change.startsWith('+') ? 'positive' : ''}`}>
              {stat.change}
            </span>
          </div>
        ))}
      </div>

      <div className="admin-quick-actions">
        <h2>Quick Actions</h2>
        <div className="quick-actions-grid">
          <Link to="/admin/articles/new" className="quick-action-card">
            <FiFileText />
            <span>Create Article</span>
          </Link>
          <Link to="/admin/categories" className="quick-action-card">
            <FiGrid />
            <span>Manage Categories</span>
          </Link>
          <Link to="/admin/users" className="quick-action-card">
            <FiUsers />
            <span>Manage Users</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard












