import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FiEdit2, FiTrash2, FiEye, FiPlus } from 'react-icons/fi'
import { format } from 'date-fns'
import { adminService } from '../../services/api'
import './AdminPages.css'

const ArticlesList = () => {
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const data = await adminService.getArticles(filter)
        setArticles(data || [])
      } catch (error) {
        console.error('Error fetching articles:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchArticles()
  }, [filter])

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this article?')) {
      try {
        await adminService.deleteArticle(id)
        setArticles(articles.filter(a => a.id !== id))
      } catch (error) {
        console.error('Error deleting article:', error)
      }
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div className="admin-filters">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="admin-select"
          >
            <option value="all">All Articles</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </div>
        <Link to="/admin/articles/new" className="btn btn-primary">
          <FiPlus /> New Article
        </Link>
      </div>

      {loading ? (
        <div className="admin-loading">Loading articles...</div>
      ) : articles.length > 0 ? (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Author</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((article) => (
                <tr key={article.id}>
                  <td>
                    <div className="article-title-cell">
                      {article.imageUrl && (
                        <img 
                          src={article.imageUrl} 
                          alt="" 
                          className="article-thumb"
                        />
                      )}
                      <span>{article.title}</span>
                    </div>
                  </td>
                  <td>{article.category?.name}</td>
                  <td>{article.author?.name}</td>
                  <td>
                    <span className={`status-badge status-${article.status}`}>
                      {article.status}
                    </span>
                  </td>
                  <td>
                    {article.publishedAt && 
                      format(new Date(article.publishedAt), 'MMM d, yyyy')}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <Link 
                        to={`/article/${article.id}`} 
                        className="action-btn"
                        title="View"
                      >
                        <FiEye />
                      </Link>
                      <Link 
                        to={`/admin/articles/${article.id}/edit`} 
                        className="action-btn"
                        title="Edit"
                      >
                        <FiEdit2 />
                      </Link>
                      <button 
                        onClick={() => handleDelete(article.id)}
                        className="action-btn action-btn--danger"
                        title="Delete"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-empty">
          <p>No articles found.</p>
          <Link to="/admin/articles/new" className="btn btn-primary">
            Create your first article
          </Link>
        </div>
      )}
    </div>
  )
}

export default ArticlesList












