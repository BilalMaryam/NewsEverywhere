import express from 'express';
import { getPool, sql } from '../database/connection.js';

const router = express.Router();

// Get featured articles
router.get('/featured', async (req, res) => {
  try {
    const count = parseInt(req.query.count) || 5;
    const pool = getPool();

    const result = await pool.request()
      .input('count', sql.Int, count)
      .query(`
        SELECT TOP (@count) 
          a.Id, a.Title, a.Summary, a.ImageUrl, a.Status, a.PublishedAt,
          c.Id as CategoryId, c.Name as CategoryName, c.Slug as CategorySlug,
          u.Id as AuthorId, u.Name as AuthorName
        FROM Articles a
        LEFT JOIN Categories c ON a.CategoryId = c.Id
        LEFT JOIN Users u ON a.AuthorId = u.Id
        WHERE a.Status = 'published' AND a.IsFeatured = 1
        ORDER BY a.PublishedAt DESC
      `);

    const articles = result.recordset.map(formatArticleList);
    res.json(articles);
  } catch (error) {
    console.error('Get featured articles error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get latest articles with pagination
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const pool = getPool();

    // Get total count
    const countResult = await pool.request()
      .query("SELECT COUNT(*) as total FROM Articles WHERE Status = 'published'");
    const totalCount = countResult.recordset[0].total;

    // Get articles
    const result = await pool.request()
      .input('limit', sql.Int, limit)
      .input('offset', sql.Int, offset)
      .query(`
        SELECT 
          a.Id, a.Title, a.Summary, a.ImageUrl, a.Status, a.PublishedAt,
          c.Id as CategoryId, c.Name as CategoryName, c.Slug as CategorySlug,
          u.Id as AuthorId, u.Name as AuthorName
        FROM Articles a
        LEFT JOIN Categories c ON a.CategoryId = c.Id
        LEFT JOIN Users u ON a.AuthorId = u.Id
        WHERE a.Status = 'published'
        ORDER BY a.PublishedAt DESC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
      `);

    const articles = result.recordset.map(formatArticleList);
    
    res.json({
      articles,
      totalCount,
      page,
      pageSize: limit,
      hasMore: (page * limit) < totalCount
    });
  } catch (error) {
    console.error('Get articles error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get article by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT 
          a.*,
          c.Id as CategoryId, c.Name as CategoryName, c.Slug as CategorySlug,
          u.Id as AuthorId, u.Name as AuthorName
        FROM Articles a
        LEFT JOIN Categories c ON a.CategoryId = c.Id
        LEFT JOIN Users u ON a.AuthorId = u.Id
        WHERE a.Id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Article not found' });
    }

    // Increment view count
    await pool.request()
      .input('id', sql.Int, id)
      .query('UPDATE Articles SET ViewCount = ViewCount + 1 WHERE Id = @id');

    // Get tags
    const tagsResult = await pool.request()
      .input('articleId', sql.Int, id)
      .query(`
        SELECT t.Name 
        FROM Tags t
        JOIN ArticleTags at ON t.Id = at.TagId
        WHERE at.ArticleId = @articleId
      `);

    const article = result.recordset[0];
    
    res.json({
      id: article.Id,
      title: article.Title,
      summary: article.Summary,
      content: article.Content,
      imageUrl: article.ImageUrl,
      imageCaption: article.ImageCaption,
      status: article.Status,
      createdAt: article.CreatedAt,
      publishedAt: article.PublishedAt,
      viewCount: article.ViewCount + 1,
      isFeatured: article.IsFeatured,
      category: article.CategoryId ? {
        id: article.CategoryId,
        name: article.CategoryName,
        slug: article.CategorySlug
      } : null,
      author: article.AuthorId ? {
        id: article.AuthorId,
        name: article.AuthorName
      } : null,
      tags: tagsResult.recordset.map(t => t.Name)
    });
  } catch (error) {
    console.error('Get article error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get articles by category
router.get('/category/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const offset = (page - 1) * limit;
    const pool = getPool();

    // Get category
    const categoryResult = await pool.request()
      .input('slug', sql.NVarChar, slug)
      .query('SELECT * FROM Categories WHERE Slug = @slug');

    if (categoryResult.recordset.length === 0) {
      return res.json({ articles: [], category: null, totalCount: 0, hasMore: false });
    }

    const category = categoryResult.recordset[0];

    // Get total count
    const countResult = await pool.request()
      .input('categoryId', sql.Int, category.Id)
      .query("SELECT COUNT(*) as total FROM Articles WHERE Status = 'published' AND CategoryId = @categoryId");
    const totalCount = countResult.recordset[0].total;

    // Get articles
    const result = await pool.request()
      .input('categoryId', sql.Int, category.Id)
      .input('limit', sql.Int, limit)
      .input('offset', sql.Int, offset)
      .query(`
        SELECT 
          a.Id, a.Title, a.Summary, a.ImageUrl, a.Status, a.PublishedAt,
          c.Id as CategoryId, c.Name as CategoryName, c.Slug as CategorySlug,
          u.Id as AuthorId, u.Name as AuthorName
        FROM Articles a
        LEFT JOIN Categories c ON a.CategoryId = c.Id
        LEFT JOIN Users u ON a.AuthorId = u.Id
        WHERE a.Status = 'published' AND a.CategoryId = @categoryId
        ORDER BY a.PublishedAt DESC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
      `);

    res.json({
      articles: result.recordset.map(formatArticleList),
      category: {
        id: category.Id,
        name: category.Name,
        slug: category.Slug,
        description: category.Description
      },
      totalCount,
      page,
      pageSize: limit,
      hasMore: (page * limit) < totalCount
    });
  } catch (error) {
    console.error('Get category articles error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get related articles
router.get('/:id/related', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    // Get article's category
    const articleResult = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT CategoryId FROM Articles WHERE Id = @id');

    if (articleResult.recordset.length === 0) {
      return res.json([]);
    }

    const categoryId = articleResult.recordset[0].CategoryId;

    const result = await pool.request()
      .input('id', sql.Int, id)
      .input('categoryId', sql.Int, categoryId)
      .query(`
        SELECT TOP 3
          a.Id, a.Title, a.Summary, a.ImageUrl, a.Status, a.PublishedAt,
          c.Id as CategoryId, c.Name as CategoryName, c.Slug as CategorySlug,
          u.Id as AuthorId, u.Name as AuthorName
        FROM Articles a
        LEFT JOIN Categories c ON a.CategoryId = c.Id
        LEFT JOIN Users u ON a.AuthorId = u.Id
        WHERE a.Status = 'published' AND a.Id != @id AND a.CategoryId = @categoryId
        ORDER BY a.PublishedAt DESC
      `);

    res.json(result.recordset.map(formatArticleList));
  } catch (error) {
    console.error('Get related articles error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Search articles
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim() === '') {
      return res.json([]);
    }

    const pool = getPool();
    const searchTerm = `%${q}%`;

    const result = await pool.request()
      .input('search', sql.NVarChar, searchTerm)
      .query(`
        SELECT TOP 50
          a.Id, a.Title, a.Summary, a.ImageUrl, a.Status, a.PublishedAt,
          c.Id as CategoryId, c.Name as CategoryName, c.Slug as CategorySlug,
          u.Id as AuthorId, u.Name as AuthorName
        FROM Articles a
        LEFT JOIN Categories c ON a.CategoryId = c.Id
        LEFT JOIN Users u ON a.AuthorId = u.Id
        WHERE a.Status = 'published' 
          AND (a.Title LIKE @search OR a.Summary LIKE @search OR a.Content LIKE @search)
        ORDER BY a.PublishedAt DESC
      `);

    res.json(result.recordset.map(formatArticleList));
  } catch (error) {
    console.error('Search articles error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to format article list response
function formatArticleList(article) {
  return {
    id: article.Id,
    title: article.Title,
    summary: article.Summary,
    imageUrl: article.ImageUrl,
    status: article.Status,
    publishedAt: article.PublishedAt,
    category: article.CategoryId ? {
      id: article.CategoryId,
      name: article.CategoryName,
      slug: article.CategorySlug
    } : null,
    author: article.AuthorId ? {
      id: article.AuthorId,
      name: article.AuthorName
    } : null
  };
}

export default router;




