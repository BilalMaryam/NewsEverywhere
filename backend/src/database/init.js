import { getPool, sql } from './connection.js';
import bcrypt from 'bcryptjs';

export const initializeDatabase = async () => {
  const pool = getPool();

  // Create tables
  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
    CREATE TABLE Users (
      Id INT IDENTITY(1,1) PRIMARY KEY,
      Name NVARCHAR(100) NOT NULL,
      Email NVARCHAR(255) NOT NULL UNIQUE,
      PasswordHash NVARCHAR(255) NOT NULL,
      Role NVARCHAR(20) NOT NULL DEFAULT 'user',
      CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
      UpdatedAt DATETIME2 NULL
    )
  `);

  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Categories' AND xtype='U')
    CREATE TABLE Categories (
      Id INT IDENTITY(1,1) PRIMARY KEY,
      Name NVARCHAR(100) NOT NULL,
      Slug NVARCHAR(100) NOT NULL UNIQUE,
      Description NVARCHAR(500) NULL,
      CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    )
  `);

  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Articles' AND xtype='U')
    CREATE TABLE Articles (
      Id INT IDENTITY(1,1) PRIMARY KEY,
      Title NVARCHAR(300) NOT NULL,
      Summary NVARCHAR(500) NOT NULL,
      Content NVARCHAR(MAX) NOT NULL,
      ImageUrl NVARCHAR(500) NULL,
      ImageCaption NVARCHAR(255) NULL,
      Status NVARCHAR(20) NOT NULL DEFAULT 'draft',
      CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
      UpdatedAt DATETIME2 NULL,
      PublishedAt DATETIME2 NULL,
      ViewCount INT NOT NULL DEFAULT 0,
      IsFeatured BIT NOT NULL DEFAULT 0,
      CategoryId INT NOT NULL,
      AuthorId INT NOT NULL,
      FOREIGN KEY (CategoryId) REFERENCES Categories(Id),
      FOREIGN KEY (AuthorId) REFERENCES Users(Id)
    )
  `);

  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Tags' AND xtype='U')
    CREATE TABLE Tags (
      Id INT IDENTITY(1,1) PRIMARY KEY,
      Name NVARCHAR(50) NOT NULL,
      Slug NVARCHAR(50) NOT NULL UNIQUE
    )
  `);

  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ArticleTags' AND xtype='U')
    CREATE TABLE ArticleTags (
      ArticleId INT NOT NULL,
      TagId INT NOT NULL,
      PRIMARY KEY (ArticleId, TagId),
      FOREIGN KEY (ArticleId) REFERENCES Articles(Id) ON DELETE CASCADE,
      FOREIGN KEY (TagId) REFERENCES Tags(Id) ON DELETE CASCADE
    )
  `);

  // Create indexes
  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Articles_Status')
    CREATE INDEX IX_Articles_Status ON Articles(Status)
  `);

  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Articles_PublishedAt')
    CREATE INDEX IX_Articles_PublishedAt ON Articles(PublishedAt)
  `);

  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Articles_IsFeatured')
    CREATE INDEX IX_Articles_IsFeatured ON Articles(IsFeatured)
  `);

  // Seed data
  await seedData(pool);
};

const seedData = async (pool) => {
  // Check if data already exists
  const categoriesResult = await pool.request().query('SELECT COUNT(*) as count FROM Categories');
  if (categoriesResult.recordset[0].count > 0) {
    console.log('📦 Database already seeded');
    return;
  }

  console.log('🌱 Seeding database...');

  // Seed Categories
  const categories = [
    { name: 'World', slug: 'world', description: 'International news and global events' },
    { name: 'Politics', slug: 'politics', description: 'Political news and government updates' },
    { name: 'Business', slug: 'business', description: 'Business news and financial markets' },
    { name: 'Technology', slug: 'technology', description: 'Tech news, gadgets, and innovation' },
    { name: 'Sports', slug: 'sports', description: 'Sports news and live updates' },
    { name: 'Entertainment', slug: 'entertainment', description: 'Celebrity news and entertainment' },
    { name: 'Science', slug: 'science', description: 'Scientific discoveries and research' },
    { name: 'Health', slug: 'health', description: 'Health news and medical updates' }
  ];

  for (const cat of categories) {
    await pool.request()
      .input('name', sql.NVarChar, cat.name)
      .input('slug', sql.NVarChar, cat.slug)
      .input('description', sql.NVarChar, cat.description)
      .query('INSERT INTO Categories (Name, Slug, Description) VALUES (@name, @slug, @description)');
  }

  // Seed Admin User
  const hashedPassword = await bcrypt.hash('Admin@123', 10);
  await pool.request()
    .input('name', sql.NVarChar, 'Admin User')
    .input('email', sql.NVarChar, 'admin@newseverywhere.com')
    .input('password', sql.NVarChar, hashedPassword)
    .input('role', sql.NVarChar, 'admin')
    .query('INSERT INTO Users (Name, Email, PasswordHash, Role) VALUES (@name, @email, @password, @role)');

  // Seed Tags
  const tags = [
    { name: 'Breaking News', slug: 'breaking-news' },
    { name: 'Analysis', slug: 'analysis' },
    { name: 'Opinion', slug: 'opinion' },
    { name: 'Investigation', slug: 'investigation' },
    { name: 'Interview', slug: 'interview' },
    { name: 'Climate', slug: 'climate' },
    { name: 'Economy', slug: 'economy' },
    { name: 'Elections', slug: 'elections' }
  ];

  for (const tag of tags) {
    await pool.request()
      .input('name', sql.NVarChar, tag.name)
      .input('slug', sql.NVarChar, tag.slug)
      .query('INSERT INTO Tags (Name, Slug) VALUES (@name, @slug)');
  }

  // Seed Sample Articles
  const articles = [
    {
      title: 'Global Leaders Gather for Climate Summit 2024',
      summary: 'World leaders convene to address urgent climate challenges and set new emissions targets for the coming decade.',
      content: '<p>In a historic gathering, leaders from over 190 countries have come together to discuss the pressing issue of climate change. The summit aims to establish new, more ambitious targets for reducing greenhouse gas emissions.</p><p>Key topics on the agenda include renewable energy transitions, carbon pricing mechanisms, and financial support for developing nations facing the brunt of climate impacts.</p><p>Environmental activists have gathered outside the venue, calling for more decisive action. "We need commitments that match the scale of the crisis," said one organizer.</p>',
      imageUrl: 'https://images.unsplash.com/photo-1569163139599-0f4517e36f51?w=1200',
      status: 'published',
      categoryId: 1,
      isFeatured: true
    },
    {
      title: 'Tech Giants Report Record Quarterly Earnings',
      summary: 'Major technology companies exceed analyst expectations with strong revenue growth driven by AI investments.',
      content: '<p>The latest earnings season has brought positive news for tech investors, with several major companies reporting better-than-expected results.</p><p>Artificial intelligence continues to be a major driver of growth, with companies investing heavily in AI infrastructure and services. Cloud computing revenue also showed strong growth across the sector.</p><p>Analysts remain cautiously optimistic about the sector outlook, though some have raised concerns about high valuations.</p>',
      imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200',
      status: 'published',
      categoryId: 4,
      isFeatured: true
    },
    {
      title: 'Championship Finals Draw Record Television Audience',
      summary: 'The highly anticipated finals broke viewership records as millions tuned in for the dramatic conclusion.',
      content: '<p>Sports fans around the world were treated to an unforgettable championship final that went down to the wire. The match drew record television audiences across multiple continents.</p><p>The dramatic finish saw the underdog team complete a remarkable comeback in the closing minutes, securing their first title in over a decade.</p><p>Social media platforms were flooded with reactions, with the event trending globally for hours after the final whistle.</p>',
      imageUrl: 'https://images.unsplash.com/photo-1461896836934- voices08b08f?w=1200',
      status: 'published',
      categoryId: 5,
      isFeatured: false
    },
    {
      title: 'Breakthrough in Renewable Energy Storage Technology',
      summary: 'Scientists announce major advancement in battery technology that could revolutionize clean energy adoption.',
      content: '<p>Researchers have unveiled a new type of battery that promises to address one of the biggest challenges in renewable energy: storage.</p><p>The new technology offers significantly higher energy density and longer lifespan than current lithium-ion batteries, while using more abundant and less environmentally harmful materials.</p><p>Industry experts say the breakthrough could accelerate the transition away from fossil fuels by making solar and wind power more practical for grid-scale deployment.</p>',
      imageUrl: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1200',
      status: 'published',
      categoryId: 7,
      isFeatured: true
    },
    {
      title: 'Central Banks Signal Policy Shift Amid Economic Data',
      summary: 'Major central banks indicate potential changes to monetary policy as inflation shows signs of cooling.',
      content: '<p>Central bankers from several major economies have signaled a potential shift in monetary policy as recent data suggests inflation pressures are easing.</p><p>Markets reacted positively to the news, with stocks rallying and bond yields declining. Economists now expect a more gradual approach to interest rate adjustments.</p><p>However, officials cautioned that the path forward remains data-dependent, and they stand ready to adjust course if economic conditions change.</p>',
      imageUrl: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=1200',
      status: 'published',
      categoryId: 3,
      isFeatured: false
    }
  ];

  for (const article of articles) {
    await pool.request()
      .input('title', sql.NVarChar, article.title)
      .input('summary', sql.NVarChar, article.summary)
      .input('content', sql.NVarChar(sql.MAX), article.content)
      .input('imageUrl', sql.NVarChar, article.imageUrl)
      .input('status', sql.NVarChar, article.status)
      .input('categoryId', sql.Int, article.categoryId)
      .input('authorId', sql.Int, 1)
      .input('isFeatured', sql.Bit, article.isFeatured)
      .input('publishedAt', sql.DateTime2, new Date())
      .query(`
        INSERT INTO Articles (Title, Summary, Content, ImageUrl, Status, CategoryId, AuthorId, IsFeatured, PublishedAt) 
        VALUES (@title, @summary, @content, @imageUrl, @status, @categoryId, @authorId, @isFeatured, @publishedAt)
      `);
  }

  console.log('✅ Database seeded successfully');
};

export default initializeDatabase;




