import sql from 'mssql/msnodesqlv8.js';
import dotenv from 'dotenv';

dotenv.config();

// Connection string for Windows Authentication using native driver
const connectionString = process.env.DB_WINDOWS_AUTH === 'true'
  ? `Driver={ODBC Driver 18 for SQL Server};Server=${process.env.DB_SERVER || 'localhost'};Database=${process.env.DB_NAME || 'NewsEverywhereDb'};Trusted_Connection=yes;TrustServerCertificate=yes;`
  : `Driver={ODBC Driver 18 for SQL Server};Server=${process.env.DB_SERVER || 'localhost'};Database=${process.env.DB_NAME || 'NewsEverywhereDb'};Uid=${process.env.DB_USER};Pwd=${process.env.DB_PASSWORD};TrustServerCertificate=yes;`;

const config = {
  connectionString: connectionString,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let pool = null;

export const connectDB = async () => {
  try {
    pool = await sql.connect(config);
    return pool;
  } catch (error) {
    console.error('Database connection error:', error.message);
    throw error;
  }
};

export const getPool = () => {
  if (!pool) {
    throw new Error('Database not connected. Call connectDB first.');
  }
  return pool;
};

export const query = async (queryString, params = []) => {
  const pool = getPool();
  const request = pool.request();
  
  // Add parameters if provided
  params.forEach((param, index) => {
    request.input(`p${index}`, param);
  });
  
  return await request.query(queryString);
};

export { sql };
