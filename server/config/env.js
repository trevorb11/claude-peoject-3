require('dotenv').config();

const config = {
  PORT: process.env.PORT || 3001,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  JWT_SECRET: process.env.JWT_SECRET,
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  DATABASE_PATH: process.env.DATABASE_PATH || './data/battlecards.db',
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
  NODE_ENV: process.env.NODE_ENV || 'development',
};

// Validate required config in production
if (config.NODE_ENV === 'production') {
  const required = ['JWT_SECRET', 'ANTHROPIC_API_KEY'];
  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
  if (config.CORS_ORIGIN === '*') {
    console.error('CORS_ORIGIN cannot be "*" in production (incompatible with credentials)');
    process.exit(1);
  }
}

// Warn in development
if (!config.JWT_SECRET) {
  console.warn('WARNING: JWT_SECRET not set. Using insecure default for development only.');
  config.JWT_SECRET = 'dev-only-insecure-jwt-secret-do-not-use-in-production';
}

if (!config.ANTHROPIC_API_KEY) {
  console.warn('WARNING: ANTHROPIC_API_KEY not set. Chat queries will fail.');
}

module.exports = config;
