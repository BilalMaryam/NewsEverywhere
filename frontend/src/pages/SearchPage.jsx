import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FiSearch } from 'react-icons/fi'
import ArticleCard from '../components/News/ArticleCard'
import { newsService } from '../services/api'
import './SearchPage.css'

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const [searchInput, setSearchInput] = useState(query)
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  useEffect(() => {
    if (query) {
      performSearch(query)
    }
  }, [query])

  const performSearch = async (searchQuery) => {
    try {
      setLoading(true)
      setSearched(true)
      const results = await newsService.searchArticles(searchQuery)
      setArticles(results || [])
    } catch (error) {
      console.error('Error searching articles:', error)
      setArticles([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (searchInput.trim()) {
      setSearchParams({ q: searchInput.trim() })
    }
  }

  return (
    <div className="search-page">
      <div className="container">
        <header className="search-header">
          <h1 className="search-title">Search News</h1>
          <form className="search-page-form" onSubmit={handleSubmit}>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search for news, topics, or keywords..."
              className="search-page-input"
              autoFocus
            />
            <button type="submit" className="search-page-btn">
              <FiSearch /> Search
            </button>
          </form>
        </header>

        {query && (
          <div className="search-info">
            <p>
              {loading ? 'Searching...' : (
                <>
                  Found <strong>{articles.length}</strong> results for{' '}
                  <strong>"{query}"</strong>
                </>
              )}
            </p>
          </div>
        )}

        {loading ? (
          <div className="search-skeleton">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton skeleton--card"></div>
            ))}
          </div>
        ) : articles.length > 0 ? (
          <div className="search-results">
            {articles.map((article) => (
              <ArticleCard 
                key={article.id} 
                article={article}
                variant="horizontal"
              />
            ))}
          </div>
        ) : searched && !loading ? (
          <div className="no-results">
            <div className="no-results-icon">🔍</div>
            <h2>No results found</h2>
            <p>Try adjusting your search terms or browse our categories.</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default SearchPage












