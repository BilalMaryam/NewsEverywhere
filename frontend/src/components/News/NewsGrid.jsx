import ArticleCard from './ArticleCard'
import './NewsGrid.css'

const NewsGrid = ({ articles, title, showViewAll = false, viewAllLink = '#' }) => {
  if (!articles?.length) return null

  return (
    <section className="news-grid-section">
      {title && (
        <div className="news-grid-header">
          <h2 className="news-grid-title">{title}</h2>
          {showViewAll && (
            <a href={viewAllLink} className="news-grid-viewall">
              View All →
            </a>
          )}
        </div>
      )}
      
      <div className="news-grid">
        {articles.map((article, index) => (
          <ArticleCard 
            key={article.id} 
            article={article}
            variant={index === 0 ? 'featured' : 'default'}
          />
        ))}
      </div>
    </section>
  )
}

export default NewsGrid












