const { createHash } = require('node:crypto');
const path = require('node:path');
const cors = require('cors');
const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const mysql = require('mysql2/promise');

const port = Number(process.env.PORT) || 3000;
const isRender = process.env.RENDER === 'true';
const localHost = process.argv.includes('--dev') ? '127.0.0.1' : undefined;
const host = isRender ? '0.0.0.0' : localHost;
const database = process.env.DB_NAME || 'details';
const dbHost = process.env.DB_HOST?.trim();
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
const googleAuth = googleClientId ? new OAuth2Client(googleClientId) : null;
const signupLock = createHash('sha256').update(`${database.toLowerCase()}:information:signup`).digest('hex');
const dbConfig = {
  host: dbHost || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  ssl: process.env.DB_SSL === 'true' ? {
    rejectUnauthorized: true,
    verifyIdentity: true,
    ca: process.env.DB_SSL_CA?.replace(/\\n/g, '\n').trim() || undefined
  } : undefined,
  charset: 'utf8mb4',
  connectTimeout: 5000
};

const db = mysql.createPool({ ...dbConfig, database });
let databaseReady;

async function initializeDatabase() {
  if (isRender && !dbHost) {
    throw new Error('Set DB_HOST to the MySQL hostname in the Render Web Service environment.');
  }

  try {
    await db.query('SELECT 1');
  } catch (error) {
    if (error.code !== 'ER_BAD_DB_ERROR') throw error;

    const bootstrap = await mysql.createConnection(dbConfig);
    try {
      await bootstrap.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [database]);
    } finally {
      await bootstrap.end();
    }
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS information (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Older installations may have only the name and email columns.
  const [columns] = await db.query('SHOW COLUMNS FROM information');
  const columnNames = new Set(columns.map((column) => column.Field));
  const changes = [];

  if (!columnNames.has('id')) {
    const hasPrimaryKey = columns.some((column) => column.Key === 'PRI');
    changes.push(`ADD COLUMN id INT AUTO_INCREMENT ${hasPrimaryKey ? 'UNIQUE' : 'PRIMARY KEY'} FIRST`);
  }
  if (!columnNames.has('created_at')) {
    changes.push('ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  }
  if (changes.length) {
    await db.query(`ALTER TABLE information ${changes.join(', ')}`);
  }
}

function ensureDatabase() {
  databaseReady ??= initializeDatabase().catch((error) => {
    console.error(`MySQL initialization failed: ${error.code || error.name}: ${error.message}`);
    databaseReady = undefined;
    throw error;
  });
  return databaseReady;
}

function readEmail(body) {
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  return email.length <= 255 && /^[^\s@]+@[^\s@]+$/.test(email) ? email : '';
}

function readDetails(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = readEmail(body);
  return name && name.length <= 100 && email ? { name, email } : null;
}

const detailsError = 'Enter a name of up to 100 characters and a valid email address.';

async function findAccount(connection, { name, email }) {
  const [rows] = await connection.execute(`
    SELECT LOWER(TRIM(name)) = LOWER(?) AS name_matches
    FROM information
    WHERE LOWER(TRIM(email)) = LOWER(?)
    ORDER BY name_matches DESC
    LIMIT 1
  `, [name, email]);
  return rows[0];
}

async function signUp(details) {
  const connection = await db.getConnection();
  let locked = false;

  try {
    // Serialize the lookup and insert while supporting tables that already have duplicate emails.
    const [[{ acquired }]] = await connection.execute('SELECT GET_LOCK(?, 5) AS acquired', [signupLock]);
    if (acquired !== 1) throw new Error('Timed out acquiring the MySQL signup lock');
    locked = true;

    const existing = await findAccount(connection, details);
    if (existing) return existing.name_matches ? 'existing' : 'name_mismatch';

    await connection.execute('INSERT INTO information (name, email) VALUES (?, ?)', [details.name, details.email]);
    return 'created';
  } finally {
    try {
      if (locked) await connection.execute('SELECT RELEASE_LOCK(?)', [signupLock]);
      connection.release();
    } catch (error) {
      console.error('Could not release MySQL signup connection:', error.message);
      connection.destroy();
    }
  }
}

function databaseUnavailable(res) {
  return res.status(503).json({ ok: false, message: 'The database is unavailable. Please try again later.' });
}

async function accountDatabaseReady(res) {
  try {
    await ensureDatabase();
    return true;
  } catch {
    databaseUnavailable(res);
    return false;
  }
}

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.post('/api/login', async (req, res) => {
  const details = readDetails(req.body);
  if (!details) return res.status(400).json({ ok: false, message: detailsError });
  if (!(await accountDatabaseReady(res))) return;

  try {
    const account = await findAccount(db, details);
    if (!account?.name_matches) {
      return res.status(404).json({ ok: false, code: 'signup_required', googleClientId: googleClientId || null });
    }
    return res.json({ ok: true, message: 'Login successful!' });
  } catch (error) {
    console.error('MySQL login failed:', error.message);
    if (!error.sqlState) return databaseUnavailable(res);
    return res.status(500).json({ ok: false, message: 'Could not check your details. Please try again.' });
  }
});

app.post('/signup', async (req, res) => {
  const details = readDetails(req.body);
  if (!details) return res.status(400).json({ ok: false, message: detailsError });

  const credential = req.body?.credential;
  if (typeof credential !== 'string' || !credential.trim()) {
    return res.status(400).json({ ok: false, message: 'Continue with Google to verify your email.' });
  }
  if (!googleAuth) {
    return res.status(503).json({ ok: false, message: 'Google sign-up is unavailable right now.' });
  }

  let payload;
  try {
    const ticket = await googleAuth.verifyIdToken({ idToken: credential, audience: googleClientId });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ ok: false, message: 'Could not verify your Google account. Please try again.' });
  }

  const googleEmail = readEmail(payload);
  if (!payload?.sub || payload.email_verified !== true || !googleEmail) {
    return res.status(401).json({ ok: false, message: 'Choose a Google account with a verified email address.' });
  }
  if (googleEmail.toLowerCase() !== details.email.toLowerCase()) {
    return res.status(400).json({ ok: false, message: 'Choose the Google account that matches the email you entered.' });
  }
  if (!(await accountDatabaseReady(res))) return;

  try {
    const result = await signUp({ name: details.name, email: googleEmail });
    if (result === 'name_mismatch') {
      return res.status(409).json({
        ok: false,
        message: 'This email is already registered. Return to login and enter the name you signed up with.'
      });
    }
    return res.json({ ok: true, message: result === 'created' ? 'Signup successful!' : 'Login successful!' });
  } catch (error) {
    console.error('MySQL signup failed:', error.message);
    if (!error.sqlState) return databaseUnavailable(res);
    return res.status(500).json({ ok: false, message: 'Could not save your details.' });
  }
});

app.get('/health', async (req, res) => {
  try {
    await ensureDatabase();
    await db.query('SELECT 1');
    return res.json({ ok: true, database: 'connected' });
  } catch {
    return res.status(503).json({ ok: false, database: 'disconnected' });
  }
});

const frontend = path.join(__dirname, '..', 'dist');
app.use(express.static(frontend));
app.get([
  '/', '/login', '/dashboard', '/surahs', '/surah', '/juz',
  '/index.html', '/login.html', '/dashboard.html', '/surahs.html', '/surah.html', '/juz.html', '/al-fatiha.html'
], (req, res, next) => {
  res.sendFile(path.join(frontend, 'index.html'), (error) => {
    if (error?.code === 'ENOENT') {
      return res.status(503).send('The frontend build is missing. Run npm run build from the project root.');
    }
    if (error) next(error);
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, message: 'Invalid request body.' });
  }
  return next(error);
});

app.listen(port, host, (error) => {
  if (error) {
    console.error('Could not start the API:', error.message);
    process.exitCode = 1;
    return;
  }

  console.log(`Server running at http://${host || 'localhost'}:${port}`);
  ensureDatabase().catch(() => {});
});
