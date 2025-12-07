import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import './FeaturedNews.css'

const FeaturedNews = ({ mainArticle, sideArticles }) => {
  if (!mainArticle) return null

  return (
    <section className="featured-news">
      <div className="featured-news__main">
        <Link to={`/article/${mainArticle.id}`} className="featured-news__link">
          <div className="featured-news__image-wrapper">
            <img 
              src={mainArticle.imageUrl || '/placeholder-news.jpg'} 
              alt={mainArticle.title}
              className="featured-news__image"
            />
            <div className="featured-news__gradient"></div>
          </div>
          
          <div className="featured-news__content">
            <span className="featured-news__category">
              {mainArticle.category?.name}
            </span>
            <h2 className="featured-news__title">{mainArticle.title}</h2>
            <p className="featured-news__summary">{mainArticle.summary}</p>
            <div className="featured-news__meta">
              <span>{mainArticle.author?.name}</span>
              <span>•</span>
              <span>
                {mainArticle.publishedAt && 
                  format(new Date(mainArticle.publishedAt), 'MMMM d, yyyy')}
              </span>
            </div>
          </div>
        </Link>
      </div>

      <div className="featured-news__side">
        {sideArticles?.map((article) => (
          <Link 
            key={article.id} 
            to={`/article/${article.id}`}
            className="featured-news__side-item"
          >
            <div className="featured-news__side-image-wrapper">
              <img 
                src={article.imageUrl || '/placeholder-news.jpg'} 
                alt={article.title}
                className="featured-news__side-image"
              />
            </div>
            <div className="featured-news__side-content">
              <span className="featured-news__side-category">
                {article.category?.name}
              </span>
              <h3 className="featured-news__side-title">{article.title}</h3>
              <span className="featured-news__side-date">
                {article.publishedAt && 
                  format(new Date(article.publishedAt), 'MMM d')}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default FeaturedNews












