// Import the mysql2 library with promise support
import mysql from 'mysql2/promise';

// Import dotenv to load environment variables from a .env file
import dotenv from 'dotenv';

// Load environment variables from .env file into process.env
dotenv.config();

// Create a connection pool to the MySQL database
const pool = mysql.createPool({
  host: process.env.DB_HOST,        // Database host (from .env)
  user: process.env.DB_USER,        // Database user (from .env)
  password: process.env.DB_PASSWORD, // Database password (from .env)
  database: process.env.DB_NAME,     // Database name (from .env)
  waitForConnections: true,         // Queue connection requests if none are available
  connectionLimit: 10,              // Maximum number of connections in the pool
  queueLimit: 0                     // Maximum number of queued connection requests (0 = unlimited)
});

// Export the pool so it can be used in other modules
export default pool;
