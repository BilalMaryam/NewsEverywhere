import { useState, useEffect } from 'react'
import FeaturedNews from '../components/News/FeaturedNews'
import NewsGrid from '../components/News/NewsGrid'
import { newsService } from '../services/api'
import './HomePage.css'

const HomePage = () => {
  const [featuredArticle, setFeaturedArticle] = useState(null)
  const [sideArticles, setSideArticles] = useState([])
  const [latestNews, setLatestNews] = useState([])
  const [categoryNews, setCategoryNews] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const [featured, latest, tech, sports] = await Promise.all([
          newsService.getFeaturedArticles(),
          newsService.getLatestArticles(),
          newsService.getArticlesByCategory('technology'),
          newsService.getArticlesByCategory('sports')
        ])

        if (featured?.length > 0) {
          setFeaturedArticle(featured[0])
          setSideArticles(featured.slice(1, 5))
        }
        setLatestNews(latest || [])
        setCategoryNews({
          technology: tech || [],
          sports: sports || []
        })
      } catch (error) {
        console.error('Error fetching news:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchNews()
  }, [])

  if (loading) {
    return (
      <div className="container">
        <div className="loading-skeleton">
          <div className="skeleton skeleton--hero"></div>
          <div className="skeleton-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton skeleton--card"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="home-page">
      <div className="container">
        <FeaturedNews 
          mainArticle={featuredArticle} 
          sideArticles={sideArticles} 
        />

        <NewsGrid 
          title="Latest News" 
          articles={latestNews.slice(0, 6)}
          showViewAll
          viewAllLink="/category/all"
        />

        <div className="category-sections">
          <NewsGrid 
            title="Technology" 
            articles={categoryNews.technology?.slice(0, 4)}
            showViewAll
            viewAllLink="/category/technology"
          />

          <NewsGrid 
            title="Sports" 
            articles={categoryNews.sports?.slice(0, 4)}
            showViewAll
            viewAllLink="/category/sports"
          />
        </div>
      </div>
    </div>
  )
}

export default HomePage












