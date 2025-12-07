import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { FiSave, FiEye, FiImage } from 'react-icons/fi'
import { adminService, newsService } from '../../services/api'
import './AdminPages.css'

const ArticleEditor = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEditing = Boolean(id)

  const [formData, setFormData] = useState({
    title: '',
    summary: '',
    content: '',
    categoryId: '',
    imageUrl: '',
    imageCaption: '',
    tags: '',
    status: 'draft'
  })
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const categoriesData = await newsService.getCategories()
        setCategories(categoriesData || [])

        if (isEditing) {
          const article = await adminService.getArticle(id)
          if (article) {
            setFormData({
              title: article.title || '',
              summary: article.summary || '',
              content: article.content || '',
              categoryId: article.categoryId || '',
              imageUrl: article.imageUrl || '',
              imageCaption: article.imageCaption || '',
              tags: article.tags?.join(', ') || '',
              status: article.status || 'draft'
            })
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [id, isEditing])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      const articleData = {
        ...formData,
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean)
      }

      if (isEditing) {
        await adminService.updateArticle(id, articleData)
      } else {
        await adminService.createArticle(articleData)
      }

      navigate('/admin/articles')
    } catch (error) {
      console.error('Error saving article:', error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="admin-loading">Loading...</div>
  }

  return (
    <div className="article-editor">
      <form onSubmit={handleSubmit} className="editor-form">
        <div className="editor-main">
          <div className="form-group">
            <label htmlFor="title" className="form-label">Title</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter article title..."
              className="form-input form-input--large"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="summary" className="form-label">Summary</label>
            <textarea
              id="summary"
              name="summary"
              value={formData.summary}
              onChange={handleChange}
              placeholder="Brief summary of the article..."
              className="form-textarea"
              rows={3}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="content" className="form-label">Content</label>
            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleChange}
              placeholder="Write your article content here... (HTML supported)"
              className="form-textarea form-textarea--editor"
              rows={20}
              required
            />
          </div>
        </div>

        <div className="editor-sidebar">
          <div className="editor-panel">
            <h3 className="panel-title">Publish</h3>
            <div className="form-group">
              <label htmlFor="status" className="form-label">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="form-select"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div className="panel-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <FiSave /> {saving ? 'Saving...' : (isEditing ? 'Update' : 'Publish')}
              </button>
              {isEditing && (
                <a 
                  href={`/article/${id}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                >
                  <FiEye /> Preview
                </a>
              )}
            </div>
          </div>

          <div className="editor-panel">
            <h3 className="panel-title">Category</h3>
            <div className="form-group">
              <select
                id="categoryId"
                name="categoryId"
                value={formData.categoryId}
                onChange={handleChange}
                className="form-select"
                required
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="editor-panel">
            <h3 className="panel-title">
              <FiImage /> Featured Image
            </h3>
            <div className="form-group">
              <input
                type="url"
                id="imageUrl"
                name="imageUrl"
                value={formData.imageUrl}
                onChange={handleChange}
                placeholder="Image URL"
                className="form-input"
              />
            </div>
            {formData.imageUrl && (
              <div className="image-preview">
                <img src={formData.imageUrl} alt="Preview" />
              </div>
            )}
            <div className="form-group">
              <input
                type="text"
                id="imageCaption"
                name="imageCaption"
                value={formData.imageCaption}
                onChange={handleChange}
                placeholder="Image caption"
                className="form-input"
              />
            </div>
          </div>

          <div className="editor-panel">
            <h3 className="panel-title">Tags</h3>
            <div className="form-group">
              <input
                type="text"
                id="tags"
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                placeholder="Separate tags with commas"
                className="form-input"
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}

export default ArticleEditor












