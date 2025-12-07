import express from 'express';
import { body, validationResult } from 'express-validator';
import { getPool, sql } from '../database/connection.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// All admin routes require authentication
router.use(authenticate);
router.use(authorize('admin', 'editor'));

// ============ ARTICLES ============

// Get all articles (admin)
router.get('/articles', async (req, res) => {
  try {
    const { filter } = req.query;
    const pool = getPool();

    let query = `
      SELECT 
        a.Id, a.Title, a.Summary, a.ImageUrl, a.Status, a.PublishedAt, a.CreatedAt,
        c.Id as CategoryId, c.Name as CategoryName, c.Slug as CategorySlug,
        u.Id as AuthorId, u.Name as AuthorName
      FROM Articles a
      LEFT JOIN Categories c ON a.CategoryId = c.Id
      LEFT JOIN Users u ON a.AuthorId = u.Id
    `;

    if (filter && filter !== 'all') {
      query += ` WHERE a.Status = @filter`;
    }
    query += ` ORDER BY a.CreatedAt DESC`;

    const request = pool.request();
    if (filter && filter !== 'all') {
      request.input('filter', sql.NVarChar, filter);
    }

    const result = await request.query(query);
    
    res.json(result.recordset.map(formatArticle));
  } catch (error) {
    console.error('Admin get articles error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single article (admin)
router.get('/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT a.*, c.Name as CategoryName, c.Slug as CategorySlug, u.Name as AuthorName
        FROM Articles a
        LEFT JOIN Categories c ON a.CategoryId = c.Id
        LEFT JOIN Users u ON a.AuthorId = u.Id
        WHERE a.Id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Article not found' });
    }

    // Get tags
    const tagsResult = await pool.request()
      .input('articleId', sql.Int, id)
      .query(`
        SELECT t.Name FROM Tags t
        JOIN ArticleTags at ON t.Id = at.TagId
        WHERE at.ArticleId = @articleId
      `);

    const article = result.recordset[0];
    res.json({
      ...formatArticleDetail(article),
      tags: tagsResult.recordset.map(t => t.Name)
    });
  } catch (error) {
    console.error('Admin get article error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create article
router.post('/articles', [
  body('title').trim().notEmpty().isLength({ max: 300 }),
  body('summary').trim().notEmpty().isLength({ max: 500 }),
  body('content').trim().notEmpty(),
  body('categoryId').isInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, summary, content, categoryId, imageUrl, imageCaption, status, tags } = req.body;
    const authorId = req.user.id;
    const pool = getPool();

    const publishedAt = status === 'published' ? new Date() : null;

    const result = await pool.request()
      .input('title', sql.NVarChar, title)
      .input('summary', sql.NVarChar, summary)
      .input('content', sql.NVarChar(sql.MAX), content)
      .input('categoryId', sql.Int, categoryId)
      .input('authorId', sql.Int, authorId)
      .input('imageUrl', sql.NVarChar, imageUrl || null)
      .input('imageCaption', sql.NVarChar, imageCaption || null)
      .input('status', sql.NVarChar, status || 'draft')
      .input('publishedAt', sql.DateTime2, publishedAt)
      .query(`
        INSERT INTO Articles (Title, Summary, Content, CategoryId, AuthorId, ImageUrl, ImageCaption, Status, PublishedAt)
        OUTPUT INSERTED.Id
        VALUES (@title, @summary, @content, @categoryId, @authorId, @imageUrl, @imageCaption, @status, @publishedAt)
      `);

    const articleId = result.recordset[0].Id;

    // Handle tags
    if (tags && tags.length > 0) {
      await updateArticleTags(pool, articleId, tags);
    }

    res.status(201).json({ id: articleId, message: 'Article created successfully' });
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update article
router.put('/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, summary, content, categoryId, imageUrl, imageCaption, status, tags } = req.body;
    const pool = getPool();

    // Check if article exists
    const existing = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT Status FROM Articles WHERE Id = @id');

    if (existing.recordset.length === 0) {
      return res.status(404).json({ message: 'Article not found' });
    }

    const wasPublished = existing.recordset[0].Status === 'published';
    let publishedAt = null;
    
    if (status === 'published' && !wasPublished) {
      publishedAt = new Date();
    }

    await pool.request()
      .input('id', sql.Int, id)
      .input('title', sql.NVarChar, title)
      .input('summary', sql.NVarChar, summary)
      .input('content', sql.NVarChar(sql.MAX), content)
      .input('categoryId', sql.Int, categoryId)
      .input('imageUrl', sql.NVarChar, imageUrl || null)
      .input('imageCaption', sql.NVarChar, imageCaption || null)
      .input('status', sql.NVarChar, status)
      .input('publishedAt', sql.DateTime2, publishedAt)
      .query(`
        UPDATE Articles SET
          Title = COALESCE(@title, Title),
          Summary = COALESCE(@summary, Summary),
          Content = COALESCE(@content, Content),
          CategoryId = COALESCE(@categoryId, CategoryId),
          ImageUrl = @imageUrl,
          ImageCaption = @imageCaption,
          Status = COALESCE(@status, Status),
          PublishedAt = COALESCE(@publishedAt, PublishedAt),
          UpdatedAt = GETUTCDATE()
        WHERE Id = @id
      `);

    // Handle tags
    if (tags) {
      await updateArticleTags(pool, id, tags);
    }

    res.json({ message: 'Article updated successfully' });
  } catch (error) {
    console.error('Update article error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete article
router.delete('/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    // Delete article tags first
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM ArticleTags WHERE ArticleId = @id');

    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Articles WHERE Id = @id');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: 'Article not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete article error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============ CATEGORIES ============

// Get all categories (admin)
router.get('/categories', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request().query(`
      SELECT c.*, 
        (SELECT COUNT(*) FROM Articles WHERE CategoryId = c.Id) as ArticleCount
      FROM Categories c
      ORDER BY c.Name
    `);

    res.json(result.recordset.map(cat => ({
      id: cat.Id,
      name: cat.Name,
      slug: cat.Slug,
      description: cat.Description,
      articleCount: cat.ArticleCount
    })));
  } catch (error) {
    console.error('Admin get categories error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create category (admin only)
router.post('/categories', authorize('admin'), [
  body('name').trim().notEmpty().isLength({ max: 100 }),
  body('slug').trim().notEmpty().isLength({ max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, slug, description } = req.body;
    const pool = getPool();

    // Check if slug exists
    const existing = await pool.request()
      .input('slug', sql.NVarChar, slug)
      .query('SELECT Id FROM Categories WHERE Slug = @slug');

    if (existing.recordset.length > 0) {
      return res.status(400).json({ message: 'Category with this slug already exists' });
    }

    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('slug', sql.NVarChar, slug)
      .input('description', sql.NVarChar, description || null)
      .query(`
        INSERT INTO Categories (Name, Slug, Description)
        OUTPUT INSERTED.*
        VALUES (@name, @slug, @description)
      `);

    const category = result.recordset[0];
    res.status(201).json({
      id: category.Id,
      name: category.Name,
      slug: category.Slug,
      description: category.Description,
      articleCount: 0
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update category (admin only)
router.put('/categories/:id', authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, description } = req.body;
    const pool = getPool();

    // Check if slug exists for another category
    if (slug) {
      const existing = await pool.request()
        .input('slug', sql.NVarChar, slug)
        .input('id', sql.Int, id)
        .query('SELECT Id FROM Categories WHERE Slug = @slug AND Id != @id');

      if (existing.recordset.length > 0) {
        return res.status(400).json({ message: 'Category with this slug already exists' });
      }
    }

    const result = await pool.request()
      .input('id', sql.Int, id)
      .input('name', sql.NVarChar, name)
      .input('slug', sql.NVarChar, slug)
      .input('description', sql.NVarChar, description)
      .query(`
        UPDATE Categories SET
          Name = COALESCE(@name, Name),
          Slug = COALESCE(@slug, Slug),
          Description = @description
        OUTPUT INSERTED.*
        WHERE Id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const category = result.recordset[0];
    res.json({
      id: category.Id,
      name: category.Name,
      slug: category.Slug,
      description: category.Description
    });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete category (admin only)
router.delete('/categories/:id', authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    // Check for articles
    const articles = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT COUNT(*) as count FROM Articles WHERE CategoryId = @id');

    if (articles.recordset[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete category with existing articles' });
    }

    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Categories WHERE Id = @id');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============ USERS ============

// Get all users (admin only)
router.get('/users', authorize('admin'), async (req, res) => {
  try {
    const { filter } = req.query;
    const pool = getPool();

    let query = 'SELECT Id, Name, Email, Role, CreatedAt FROM Users';
    const request = pool.request();

    if (filter && filter !== 'all') {
      query += ' WHERE Role = @filter';
      request.input('filter', sql.NVarChar, filter);
    }
    query += ' ORDER BY CreatedAt DESC';

    const result = await request.query(query);

    res.json(result.recordset.map(user => ({
      id: user.Id,
      name: user.Name,
      email: user.Email,
      role: user.Role,
      createdAt: user.CreatedAt
    })));
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user role (admin only)
router.put('/users/:id/role', authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const pool = getPool();

    const validRoles = ['user', 'editor', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const result = await pool.request()
      .input('id', sql.Int, id)
      .input('role', sql.NVarChar, role)
      .query(`
        UPDATE Users SET Role = @role, UpdatedAt = GETUTCDATE()
        OUTPUT INSERTED.Id, INSERTED.Name, INSERTED.Email, INSERTED.Role, INSERTED.CreatedAt
        WHERE Id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = result.recordset[0];
    res.json({
      id: user.Id,
      name: user.Name,
      email: user.Email,
      role: user.Role,
      createdAt: user.CreatedAt
    });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete user (admin only)
router.delete('/users/:id', authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    // Check for articles
    const articles = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT COUNT(*) as count FROM Articles WHERE AuthorId = @id');

    if (articles.recordset[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete user with existing articles' });
    }

    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Users WHERE Id = @id');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============ HELPERS ============

async function updateArticleTags(pool, articleId, tagNames) {
  // Remove existing tags
  await pool.request()
    .input('articleId', sql.Int, articleId)
    .query('DELETE FROM ArticleTags WHERE ArticleId = @articleId');

  // Add new tags
  for (const tagName of tagNames) {
    const slug = tagName.toLowerCase().replace(/\s+/g, '-');
    
    // Get or create tag
    let tagResult = await pool.request()
      .input('slug', sql.NVarChar, slug)
      .query('SELECT Id FROM Tags WHERE Slug = @slug');

    let tagId;
    if (tagResult.recordset.length === 0) {
      const newTag = await pool.request()
        .input('name', sql.NVarChar, tagName)
        .input('slug', sql.NVarChar, slug)
        .query('INSERT INTO Tags (Name, Slug) OUTPUT INSERTED.Id VALUES (@name, @slug)');
      tagId = newTag.recordset[0].Id;
    } else {
      tagId = tagResult.recordset[0].Id;
    }

    // Add article-tag relationship
    await pool.request()
      .input('articleId', sql.Int, articleId)
      .input('tagId', sql.Int, tagId)
      .query('INSERT INTO ArticleTags (ArticleId, TagId) VALUES (@articleId, @tagId)');
  }
}

function formatArticle(article) {
  return {
    id: article.Id,
    title: article.Title,
    summary: article.Summary,
    imageUrl: article.ImageUrl,
    status: article.Status,
    publishedAt: article.PublishedAt,
    createdAt: article.CreatedAt,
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

function formatArticleDetail(article) {
  return {
    id: article.Id,
    title: article.Title,
    summary: article.Summary,
    content: article.Content,
    imageUrl: article.ImageUrl,
    imageCaption: article.ImageCaption,
    status: article.Status,
    createdAt: article.CreatedAt,
    publishedAt: article.PublishedAt,
    viewCount: article.ViewCount,
    isFeatured: article.IsFeatured,
    categoryId: article.CategoryId,
    category: article.CategoryName ? {
      id: article.CategoryId,
      name: article.CategoryName,
      slug: article.CategorySlug
    } : null,
    author: article.AuthorName ? {
      id: article.AuthorId,
      name: article.AuthorName
    } : null
  };
}

export default router;




