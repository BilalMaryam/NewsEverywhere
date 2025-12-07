import { useState, useEffect } from 'react'
import { FiEdit2, FiTrash2, FiPlus, FiX } from 'react-icons/fi'
import { adminService } from '../../services/api'
import './AdminPages.css'

const CategoriesList = () => {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [formData, setFormData] = useState({ name: '', slug: '', description: '' })

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const data = await adminService.getCategories()
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const openModal = (category = null) => {
    if (category) {
      setEditingCategory(category)
      setFormData({
        name: category.name,
        slug: category.slug,
        description: category.description || ''
      })
    } else {
      setEditingCategory(null)
      setFormData({ name: '', slug: '', description: '' })
    }
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingCategory(null)
    setFormData({ name: '', slug: '', description: '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingCategory) {
        await adminService.updateCategory(editingCategory.id, formData)
      } else {
        await adminService.createCategory(formData)
      }
      fetchCategories()
      closeModal()
    } catch (error) {
      console.error('Error saving category:', error)
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        await adminService.deleteCategory(id)
        setCategories(categories.filter(c => c.id !== id))
      } catch (error) {
        console.error('Error deleting category:', error)
      }
    }
  }

  const generateSlug = (name) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h2>Manage Categories</h2>
        <button onClick={() => openModal()} className="btn btn-primary">
          <FiPlus /> Add Category
        </button>
      </div>

      {loading ? (
        <div className="admin-loading">Loading categories...</div>
      ) : categories.length > 0 ? (
        <div className="categories-grid">
          {categories.map((category) => (
            <div key={category.id} className="category-card">
              <div className="category-card-content">
                <h3>{category.name}</h3>
                <p className="category-slug">/{category.slug}</p>
                {category.description && (
                  <p className="category-description">{category.description}</p>
                )}
                <p className="category-count">{category.articleCount || 0} articles</p>
              </div>
              <div className="category-card-actions">
                <button 
                  onClick={() => openModal(category)}
                  className="action-btn"
                  title="Edit"
                >
                  <FiEdit2 />
                </button>
                <button 
                  onClick={() => handleDelete(category.id)}
                  className="action-btn action-btn--danger"
                  title="Delete"
                >
                  <FiTrash2 />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="admin-empty">
          <p>No categories found.</p>
          <button onClick={() => openModal()} className="btn btn-primary">
            Create your first category
          </button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingCategory ? 'Edit Category' : 'New Category'}</h3>
              <button onClick={closeModal} className="modal-close">
                <FiX />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label htmlFor="name" className="form-label">Name</label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({
                    ...formData,
                    name: e.target.value,
                    slug: editingCategory ? formData.slug : generateSlug(e.target.value)
                  })}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="slug" className="form-label">Slug</label>
                <input
                  type="text"
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="description" className="form-label">Description</label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-textarea"
                  rows={3}
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={closeModal} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCategory ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default CategoriesList












