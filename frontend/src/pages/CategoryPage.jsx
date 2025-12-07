import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import ArticleCard from '../components/News/ArticleCard'
import { newsService } from '../services/api'
import './CategoryPage.css'

const CategoryPage = () => {
  const { slug } = useParams()
  const [articles, setArticles] = useState([])
  const [category, setCategory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  useEffect(() => {
    const fetchCategoryArticles = async () => {
      try {
        setLoading(true)
        setPage(1)
        const data = await newsService.getArticlesByCategory(slug, 1)
        setArticles(data.articles || [])
        setCategory(data.category)
        setHasMore(data.hasMore)
      } catch (error) {
        console.error('Error fetching category articles:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchCategoryArticles()
  }, [slug])

  const loadMore = async () => {
    try {
      const nextPage = page + 1
      const data = await newsService.getArticlesByCategory(slug, nextPage)
      setArticles(prev => [...prev, ...(data.articles || [])])
      setPage(nextPage)
      setHasMore(data.hasMore)
    } catch (error) {
      console.error('Error loading more articles:', error)
    }
  }

  const categoryNames = {
    world: 'World News',
    politics: 'Politics',
    business: 'Business',
    technology: 'Technology',
    sports: 'Sports',
    entertainment: 'Entertainment',
    science: 'Science',
    health: 'Health'
  }

  if (loading) {
    return (
      <div className="container">
        <div className="category-skeleton">
          <div className="skeleton skeleton--header"></div>
          <div className="skeleton-grid">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="skeleton skeleton--card"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="category-page">
      <div className="container">
        <header className="category-header">
          <h1 className="category-title">
            {category?.name || categoryNames[slug] || slug}
          </h1>
          <p className="category-description">
            {category?.description || `Latest ${categoryNames[slug] || slug} news and updates from around the world.`}
          </p>
        </header>

        {articles.length > 0 ? (
          <>
            <div className="category-grid">
              {articles.map((article, index) => (
                <ArticleCard 
                  key={article.id} 
                  article={article}
                  variant={index < 2 ? 'featured' : 'default'}
                />
              ))}
            </div>

            {hasMore && (
              <div className="load-more">
                <button onClick={loadMore} className="btn btn-outline">
                  Load More Articles
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="no-articles">
            <p>No articles found in this category.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default CategoryPage












