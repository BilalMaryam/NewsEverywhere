import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import './ArticleCard.css'

const ArticleCard = ({ article, variant = 'default' }) => {
  const { id, title, summary, imageUrl, category, author, publishedAt } = article

  return (
    <article className={`article-card article-card--${variant}`}>
      <Link to={`/article/${id}`} className="article-card__image-link">
        <div className="article-card__image-wrapper">
          <img 
            src={imageUrl || '/placeholder-news.jpg'} 
            alt={title}
            className="article-card__image"
            loading="lazy"
          />
          <div className="article-card__overlay"></div>
        </div>
      </Link>
      
      <div className="article-card__content">
        <Link to={`/category/${category?.slug}`} className="article-card__category">
          {category?.name}
        </Link>
        
        <Link to={`/article/${id}`}>
          <h3 className="article-card__title">{title}</h3>
        </Link>
        
        {variant !== 'compact' && (
          <p className="article-card__summary">{summary}</p>
        )}
        
        <div className="article-card__meta">
          <span className="article-card__author">{author?.name}</span>
          <span className="article-card__date">
            {publishedAt && format(new Date(publishedAt), 'MMM d, yyyy')}
          </span>
        </div>
      </div>
    </article>
  )
}

export default ArticleCard












