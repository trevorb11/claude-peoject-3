require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 3001,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  JWT_SECRET: process.env.JWT_SECRET || 'change-this-in-production',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  DATABASE_PATH: process.env.DATABASE_PATH || './data/battlecards.db',
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
};
