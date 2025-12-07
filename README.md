# NewsEverywhere

A modern, full-stack news web application built with React.js frontend and Node.js/Express backend, using SQL Server for data persistence.

## 🏗️ Project Structure

```
NewsEverywhere/
├── frontend/                 # React.js frontend application
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   ├── Layout/       # Header, Footer, Layout components
│   │   │   └── News/         # News-specific components
│   │   ├── pages/            # Page components
│   │   │   ├── Admin/        # Admin dashboard pages
│   │   │   └── Auth/         # Authentication pages
│   │   ├── services/         # API service layer
│   │   └── styles/           # Global styles
│   ├── package.json
│   └── vite.config.js
│
├── backend/                  # Node.js/Express backend API
│   ├── src/
│   │   ├── database/         # Database connection and initialization
│   │   ├── middleware/       # Auth middleware
│   │   └── routes/           # API route handlers
│   ├── package.json
│   └── .env                  # Environment configuration
│
└── README.md
```

## ✨ Features

### Frontend
- 📰 Modern, responsive news portal design
- 🎨 Dark theme with editorial aesthetic
- 🔍 Article search functionality
- 📂 Category-based article browsing
- 👤 User authentication (Login/Register)
- 🛠️ Admin dashboard for content management
- 📱 Mobile-responsive design

### Backend
- 🔐 JWT-based authentication
- 📝 Full CRUD operations for articles
- 🏷️ Category and tag management
- 👥 User management with role-based access
- 🗄️ SQL Server database with auto-initialization

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18 or higher)
- **SQL Server** (LocalDB, Express, or full version)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file with your configuration:
   ```env
   # Database Configuration
   DB_SERVER=localhost
   DB_NAME=NewsEverywhereDb
   DB_TRUST_SERVER_CERTIFICATE=true
   DB_WINDOWS_AUTH=true
   
   # JWT Configuration
   JWT_SECRET=YourSuperSecretKeyForJwtTokenGeneration_MustBeAtLeast32Characters!
   JWT_EXPIRES_IN=7d
   
   # Server Configuration
   PORT=5001
   NODE_ENV=development
   
   # Frontend URL for CORS
   FRONTEND_URL=http://localhost:3000
   ```

4. Start the backend:
   ```bash
   npm run dev
   ```

   The API will be available at `http://localhost:5001`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

   The frontend will be available at `http://localhost:3000`

## 📚 API Endpoints

### Public Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/articles` | Get latest articles |
| GET | `/api/articles/featured` | Get featured articles |
| GET | `/api/articles/:id` | Get article by ID |
| GET | `/api/articles/category/:slug` | Get articles by category |
| GET | `/api/articles/search?q={query}` | Search articles |
| GET | `/api/categories` | Get all categories |
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/register` | User registration |

### Admin Endpoints (Requires Authentication)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/articles` | Get all articles (admin) |
| POST | `/api/admin/articles` | Create article |
| PUT | `/api/admin/articles/:id` | Update article |
| DELETE | `/api/admin/articles/:id` | Delete article |
| POST | `/api/admin/categories` | Create category |
| PUT | `/api/admin/categories/:id` | Update category |
| DELETE | `/api/admin/categories/:id` | Delete category |
| GET | `/api/admin/users` | Get all users |
| PUT | `/api/admin/users/:id/role` | Update user role |
| DELETE | `/api/admin/users/:id` | Delete user |

## 🔐 Default Admin Credentials

After the database is initialized, use these credentials to access the admin panel:
- **Email:** admin@newseverywhere.com
- **Password:** Admin@123

## 🗄️ Database Schema

### Tables
- **Users** - User accounts and authentication
- **Categories** - News categories
- **Articles** - News articles
- **Tags** - Article tags
- **ArticleTags** - Many-to-many relationship between articles and tags

The database tables and seed data are automatically created when you start the backend server.

## 🛠️ Technology Stack

### Frontend
- React 18
- React Router v6
- Axios
- Vite
- date-fns
- react-icons

### Backend
- Node.js
- Express.js
- mssql (SQL Server driver)
- JWT Authentication
- bcryptjs for password hashing
- express-validator

## 📝 Development Notes

### Environment Variables

For SQL Server with Windows Authentication:
```env
DB_WINDOWS_AUTH=true
```

For SQL Server with SQL Authentication:
```env
DB_WINDOWS_AUTH=false
DB_USER=your_username
DB_PASSWORD=your_password
```

### Building for Production

Frontend:
```bash
cd frontend
npm run build
```

Backend:
```bash
cd backend
npm start
```

## 📄 License

This project is open source and available under the MIT License.
