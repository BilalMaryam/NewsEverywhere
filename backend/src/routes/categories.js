import express from 'express';
import { getPool, sql } from '../database/connection.js';

const router = express.Router();

// Get all categories
router.get('/', async (req, res) => {
  try {
    const pool = getPool();

    const result = await pool.request().query(`
      SELECT 
        c.*,
        (SELECT COUNT(*) FROM Articles a WHERE a.CategoryId = c.Id AND a.Status = 'published') as ArticleCount
      FROM Categories c
      ORDER BY c.Name
    `);

    const categories = result.recordset.map(cat => ({
      id: cat.Id,
      name: cat.Name,
      slug: cat.Slug,
      description: cat.Description,
      articleCount: cat.ArticleCount
    }));

    res.json(categories);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get category by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = getPool();

    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT 
          c.*,
          (SELECT COUNT(*) FROM Articles a WHERE a.CategoryId = c.Id AND a.Status = 'published') as ArticleCount
        FROM Categories c
        WHERE c.Id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const cat = result.recordset[0];
    res.json({
      id: cat.Id,
      name: cat.Name,
      slug: cat.Slug,
      description: cat.Description,
      articleCount: cat.ArticleCount
    });
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get category by slug
router.get('/slug/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const pool = getPool();

    const result = await pool.request()
      .input('slug', sql.NVarChar, slug)
      .query(`
        SELECT 
          c.*,
          (SELECT COUNT(*) FROM Articles a WHERE a.CategoryId = c.Id AND a.Status = 'published') as ArticleCount
        FROM Categories c
        WHERE c.Slug = @slug
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const cat = result.recordset[0];
    res.json({
      id: cat.Id,
      name: cat.Name,
      slug: cat.Slug,
      description: cat.Description,
      articleCount: cat.ArticleCount
    });
  } catch (error) {
    console.error('Get category by slug error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;




