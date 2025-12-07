import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { format } from 'date-fns'
import { FiClock, FiUser, FiShare2, FiBookmark } from 'react-icons/fi'
import ArticleCard from '../components/News/ArticleCard'
import { newsService } from '../services/api'
import './ArticlePage.css'

const ArticlePage = () => {
  const { id } = useParams()
  const [article, setArticle] = useState(null)
  const [relatedArticles, setRelatedArticles] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        setLoading(true)
        const [articleData, related] = await Promise.all([
          newsService.getArticleById(id),
          newsService.getRelatedArticles(id)
        ])
        setArticle(articleData)
        setRelatedArticles(related || [])
      } catch (error) {
        console.error('Error fetching article:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchArticle()
    window.scrollTo(0, 0)
  }, [id])

  if (loading) {
    return (
      <div className="container">
        <div className="article-skeleton">
          <div className="skeleton skeleton--title"></div>
          <div className="skeleton skeleton--meta"></div>
          <div className="skeleton skeleton--image"></div>
          <div className="skeleton skeleton--text"></div>
          <div className="skeleton skeleton--text"></div>
          <div className="skeleton skeleton--text short"></div>
        </div>
      </div>
    )
  }

  if (!article) {
    return (
      <div className="container">
        <div className="article-not-found">
          <h1>Article Not Found</h1>
          <p>The article you're looking for doesn't exist or has been removed.</p>
          <Link to="/" className="btn btn-primary">Back to Home</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="article-page">
      <article className="article">
        <header className="article__header">
          <div className="container container--narrow">
            <Link 
              to={`/category/${article.category?.slug}`} 
              className="article__category"
            >
              {article.category?.name}
            </Link>
            
            <h1 className="article__title">{article.title}</h1>
            
            <p className="article__summary">{article.summary}</p>
            
            <div className="article__meta">
              <div className="article__author">
                <div className="article__author-avatar">
                  {article.author?.name?.charAt(0)}
                </div>
                <div className="article__author-info">
                  <span className="article__author-name">
                    <FiUser /> {article.author?.name}
                  </span>
                  <span className="article__date">
                    <FiClock /> 
                    {article.publishedAt && 
                      format(new Date(article.publishedAt), 'MMMM d, yyyy • h:mm a')}
                  </span>
                </div>
              </div>
              
              <div className="article__actions">
                <button className="article__action-btn" aria-label="Share">
                  <FiShare2 />
                </button>
                <button className="article__action-btn" aria-label="Bookmark">
                  <FiBookmark />
                </button>
              </div>
            </div>
          </div>
        </header>

        {article.imageUrl && (
          <figure className="article__hero">
            <img 
              src={article.imageUrl} 
              alt={article.title}
              className="article__hero-image"
            />
            {article.imageCaption && (
              <figcaption className="article__hero-caption">
                {article.imageCaption}
              </figcaption>
            )}
          </figure>
        )}

        <div className="container container--narrow">
          <div 
            className="article__content"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />

          {article.tags?.length > 0 && (
            <div className="article__tags">
              <span className="article__tags-label">Tags:</span>
              {article.tags.map((tag) => (
                <Link 
                  key={tag} 
                  to={`/search?tag=${tag}`}
                  className="article__tag"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}
        </div>
      </article>

      {relatedArticles.length > 0 && (
        <section className="related-articles">
          <div className="container">
            <h2 className="related-articles__title">Related Articles</h2>
            <div className="related-articles__grid">
              {relatedArticles.slice(0, 3).map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default ArticlePage












