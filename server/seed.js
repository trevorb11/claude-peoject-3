/**
 * Seed script: creates a default Vitale Homes client and admin user.
 *
 * Usage: node server/seed.js
 *
 * Environment variables:
 *   SEED_ADMIN_EMAIL    (default: admin@vitale.com)
 *   SEED_ADMIN_PASSWORD (required)
 *   SEED_SALES_EMAIL    (default: sales@vitale.com)
 *   SEED_SALES_PASSWORD (required)
 */
const bcrypt = require('bcryptjs');
require('dotenv').config();
const db = require('./models/database');

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@vitale.com';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const SALES_EMAIL = process.env.SEED_SALES_EMAIL || 'sales@vitale.com';
const SALES_PASSWORD = process.env.SEED_SALES_PASSWORD;

if (!ADMIN_PASSWORD || !SALES_PASSWORD) {
  console.error('Error: SEED_ADMIN_PASSWORD and SEED_SALES_PASSWORD environment variables are required.');
  console.error('Example: SEED_ADMIN_PASSWORD=MySecure123 SEED_SALES_PASSWORD=SalesSecure123 node server/seed.js');
  process.exit(1);
}

// Create client
const existingClient = db.prepare('SELECT id FROM clients WHERE slug = ?').get('vitale');
let clientId;

if (existingClient) {
  clientId = existingClient.id;
  console.log(`Client "Vitale Homes" already exists (id: ${clientId})`);
} else {
  const result = db
    .prepare('INSERT INTO clients (name, slug) VALUES (?, ?)')
    .run('Vitale Homes', 'vitale');
  clientId = result.lastInsertRowid;
  console.log(`Created client "Vitale Homes" (id: ${clientId})`);
}

// Create admin user
const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(ADMIN_EMAIL);

if (existingUser) {
  console.log(`Admin user "${ADMIN_EMAIL}" already exists`);
} else {
  const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
  db.prepare('INSERT INTO users (client_id, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
    clientId,
    ADMIN_EMAIL,
    hash,
    'admin'
  );
  console.log(`Created admin user: ${ADMIN_EMAIL}`);
}

// Create sales rep user
const existingSales = db.prepare('SELECT id FROM users WHERE email = ?').get(SALES_EMAIL);

if (existingSales) {
  console.log(`Sales user "${SALES_EMAIL}" already exists`);
} else {
  const hash = bcrypt.hashSync(SALES_PASSWORD, 10);
  db.prepare('INSERT INTO users (client_id, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
    clientId,
    SALES_EMAIL,
    hash,
    'sales_rep'
  );
  console.log(`Created sales user: ${SALES_EMAIL}`);
}

console.log('\nSeed complete. You can now start the server with: npm run server');
