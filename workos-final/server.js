/**
 * C1X WorkOS Enterprise — Backend Server
 * Node.js + Express — Full API for 500 employees
 * Supports: Auth, HR, Mail, Chat, SOP, Storage, Vendors, Tasks
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const Database = require('better-sqlite3');

const app = express();
const server = http.createServer(app);
const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:3001',
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: (origin, cb) => cb(null, true),
    credentials: true
  }
});

// ── Config ────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'c1x-workos-secret-2025';
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, 'uploads');
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'workos.db');
const MAX_STORAGE_PER_USER = 2 * 1024 * 1024 * 1024; // 2GB in bytes

// Ensure upload dirs exist
['avatars','files','sop','mail-attachments'].forEach(d => {
  fs.mkdirSync(path.join(UPLOADS_DIR, d), { recursive: true });
});

// ── Database Setup ────────────────────────────────────────────────────────
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  -- Users / Employees
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'employee', -- admin | employee | guest
    department TEXT,
    designation TEXT,
    phone TEXT,
    bio TEXT,
    avatar_url TEXT,
    theme TEXT DEFAULT 'light',
    accent_color TEXT DEFAULT '#2a78d6',
    sidebar_collapsed INTEGER DEFAULT 0,
    dashboard_layout TEXT DEFAULT '[]',
    status TEXT DEFAULT 'active', -- active | inactive | suspended
    storage_used INTEGER DEFAULT 0,
    hired_date TEXT,
    salary_base REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Departments
  CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    manager_id TEXT REFERENCES users(id),
    budget REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Tasks
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    assignee_id TEXT REFERENCES users(id),
    reporter_id TEXT REFERENCES users(id),
    project TEXT,
    status TEXT DEFAULT 'todo', -- todo | in_progress | review | done
    priority TEXT DEFAULT 'medium', -- low | medium | high | critical
    due_date TEXT,
    ai_label TEXT,
    tags TEXT DEFAULT '[]',
    attachments TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Task comments
  CREATE TABLE IF NOT EXISTS task_comments (
    id TEXT PRIMARY KEY,
    task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
    author_id TEXT REFERENCES users(id),
    body TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Attendance
  CREATE TABLE IF NOT EXISTS attendance (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    date TEXT NOT NULL,
    check_in TEXT,
    check_out TEXT,
    status TEXT DEFAULT 'present', -- present | absent | late | half_day | wfh
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Leave requests
  CREATE TABLE IF NOT EXISTS leave_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    type TEXT DEFAULT 'annual', -- annual | sick | unpaid | maternity | paternity
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    reason TEXT,
    status TEXT DEFAULT 'pending', -- pending | approved | rejected
    approved_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Finance - Transactions
  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL, -- income | expense
    amount REAL NOT NULL,
    category TEXT,
    description TEXT,
    reference TEXT,
    recorded_by TEXT REFERENCES users(id),
    date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Finance - Invoices
  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    client_name TEXT NOT NULL,
    amount REAL NOT NULL,
    status TEXT DEFAULT 'pending', -- pending | paid | overdue | cancelled
    due_date TEXT,
    description TEXT,
    created_by TEXT REFERENCES users(id),
    paid_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Payroll
  CREATE TABLE IF NOT EXISTS payroll_runs (
    id TEXT PRIMARY KEY,
    period_month INTEGER NOT NULL,
    period_year INTEGER NOT NULL,
    run_by TEXT REFERENCES users(id),
    status TEXT DEFAULT 'draft', -- draft | processed | paid
    total_disbursed REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payslips (
    id TEXT PRIMARY KEY,
    payroll_run_id TEXT REFERENCES payroll_runs(id),
    employee_id TEXT REFERENCES users(id),
    base_salary REAL DEFAULT 0,
    deductions REAL DEFAULT 0,
    bonuses REAL DEFAULT 0,
    net_pay REAL DEFAULT 0,
    paid_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Internal Mail
  CREATE TABLE IF NOT EXISTS mail (
    id TEXT PRIMARY KEY,
    from_id TEXT REFERENCES users(id),
    to_ids TEXT NOT NULL DEFAULT '[]',   -- JSON array of user IDs
    cc_ids TEXT DEFAULT '[]',
    bcc_ids TEXT DEFAULT '[]',
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    folder TEXT DEFAULT 'inbox',         -- inbox | sent | drafts | trash | starred
    is_read INTEGER DEFAULT 0,
    is_starred INTEGER DEFAULT 0,
    attachments TEXT DEFAULT '[]',
    parent_id TEXT REFERENCES mail(id),  -- for threads
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- External Mail (for vendor/client coordination)
  CREATE TABLE IF NOT EXISTS external_mail (
    id TEXT PRIMARY KEY,
    direction TEXT NOT NULL,   -- inbound | outbound
    from_email TEXT,
    to_email TEXT,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    vendor_id TEXT,
    attachments TEXT DEFAULT '[]',
    is_read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Chat Channels
  CREATE TABLE IF NOT EXISTS channels (
    id TEXT PRIMARY KEY,
    name TEXT,
    type TEXT DEFAULT 'public', -- public | private | direct
    created_by TEXT REFERENCES users(id),
    members TEXT DEFAULT '[]',  -- JSON array of user IDs
    description TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Chat Messages
  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    channel_id TEXT REFERENCES channels(id) ON DELETE CASCADE,
    sender_id TEXT REFERENCES users(id),
    body TEXT NOT NULL,
    type TEXT DEFAULT 'text',  -- text | file | image | system
    file_url TEXT,
    file_name TEXT,
    reactions TEXT DEFAULT '{}',
    is_edited INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- SOPs (Standard Operating Procedures)
  CREATE TABLE IF NOT EXISTS sops (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT,
    department TEXT,
    version TEXT DEFAULT '1.0',
    status TEXT DEFAULT 'draft', -- draft | review | approved | archived
    author_id TEXT REFERENCES users(id),
    approved_by TEXT REFERENCES users(id),
    content TEXT NOT NULL DEFAULT '',
    tags TEXT DEFAULT '[]',
    error_flags TEXT DEFAULT '[]',  -- JSON array of detected issues
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- SOP Versions (history)
  CREATE TABLE IF NOT EXISTS sop_versions (
    id TEXT PRIMARY KEY,
    sop_id TEXT REFERENCES sops(id) ON DELETE CASCADE,
    version TEXT NOT NULL,
    content TEXT NOT NULL,
    changed_by TEXT REFERENCES users(id),
    change_notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- File Storage
  CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    owner_id TEXT REFERENCES users(id),
    name TEXT NOT NULL,
    original_name TEXT NOT NULL,
    path TEXT NOT NULL,
    size INTEGER NOT NULL,
    mime_type TEXT,
    folder_path TEXT DEFAULT '/',
    is_shared INTEGER DEFAULT 0,
    shared_with TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Folders
  CREATE TABLE IF NOT EXISTS folders (
    id TEXT PRIMARY KEY,
    owner_id TEXT REFERENCES users(id),
    name TEXT NOT NULL,
    parent_path TEXT DEFAULT '/',
    path TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Vendors / Third-party
  CREATE TABLE IF NOT EXISTS vendors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT,            -- technology | banking | legal | logistics | vendor | consultant
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    website TEXT,
    contract_status TEXT DEFAULT 'pending', -- active | negotiating | pending | expired
    integration_status TEXT DEFAULT 'not_integrated',
    notes TEXT,
    tags TEXT DEFAULT '[]',
    documents TEXT DEFAULT '[]',
    created_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- Vendor interactions / coordination
  CREATE TABLE IF NOT EXISTS vendor_interactions (
    id TEXT PRIMARY KEY,
    vendor_id TEXT REFERENCES vendors(id) ON DELETE CASCADE,
    logged_by TEXT REFERENCES users(id),
    type TEXT,   -- email | call | meeting | document | note
    subject TEXT,
    notes TEXT NOT NULL,
    attachments TEXT DEFAULT '[]',
    date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Notifications
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT,
    link TEXT,
    is_read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Announcements
  CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    author_id TEXT REFERENCES users(id),
    audience TEXT DEFAULT 'all', -- all | department name
    priority TEXT DEFAULT 'normal', -- normal | important | urgent
    is_pinned INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Inventory
  CREATE TABLE IF NOT EXISTS inventory (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sku TEXT UNIQUE,
    category TEXT,
    quantity INTEGER DEFAULT 0,
    reorder_level INTEGER DEFAULT 10,
    unit_cost REAL DEFAULT 0,
    location TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS stock_movements (
    id TEXT PRIMARY KEY,
    item_id TEXT REFERENCES inventory(id),
    type TEXT NOT NULL, -- in | out | adjust
    quantity INTEGER NOT NULL,
    reference TEXT,
    notes TEXT,
    moved_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Activity log
  CREATE TABLE IF NOT EXISTS activity_log (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    details TEXT,
    ip_address TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// ── Seed initial admin ──────────────────────────────────────────────────
function seedAdmin() {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get('vaishak@corridoronex.com');
  if (existing) return;

  const adminId = uuidv4();
  const hash = bcrypt.hashSync('c1x2025', 10);

  db.prepare(`INSERT INTO users (id, name, email, password_hash, role, department, designation, hired_date, salary_base)
    VALUES (?, ?, ?, ?, 'admin', 'Executive', 'Founder & CEO', '2024-01-01', 0)`)
    .run(adminId, 'Vaishak', 'vaishak@corridoronex.com', hash);

  const codirId = uuidv4();
  db.prepare(`INSERT INTO users (id, name, email, password_hash, role, department, designation, hired_date, salary_base)
    VALUES (?, ?, ?, ?, 'admin', 'Executive', 'Co-Director', '2024-01-01', 0)`)
    .run(codirId, 'Arockia Ruban', 'ruban@corridoronex.com', hash);

  const depts = [
    { id: uuidv4(), name: 'Business Development', manager_id: adminId },
    { id: uuidv4(), name: 'Operations', manager_id: codirId },
    { id: uuidv4(), name: 'Research & Intelligence', manager_id: codirId },
    { id: uuidv4(), name: 'Marketing & Content', manager_id: adminId },
    { id: uuidv4(), name: 'Technology', manager_id: codirId },
    { id: uuidv4(), name: 'Executive', manager_id: adminId },
  ];
  const insertDept = db.prepare('INSERT OR IGNORE INTO departments (id, name, manager_id) VALUES (?, ?, ?)');
  depts.forEach(d => insertDept.run(d.id, d.name, d.manager_id));

  const employees = [
    { name: 'Kavya Mohan', email: 'bd@corridoronex.com', dept: 'Business Development', designation: 'BD Associate', salary: 35000 },
    { name: 'Siva Raman', email: 'ops@corridoronex.com', dept: 'Operations', designation: 'Operations & Admin', salary: 30000 },
    { name: 'Divya Priya', email: 'research@corridoronex.com', dept: 'Research & Intelligence', designation: 'Research Analyst', salary: 32000 },
    { name: 'Arun Kumar', email: 'marketing@corridoronex.com', dept: 'Marketing & Content', designation: 'Marketing Associate', salary: 28000 },
  ];
  employees.forEach(e => {
    db.prepare(`INSERT OR IGNORE INTO users (id, name, email, password_hash, role, department, designation, hired_date, salary_base)
      VALUES (?, ?, ?, ?, 'employee', ?, ?, '2025-06-01', ?)`)
      .run(uuidv4(), e.name, e.email, hash, e.dept, e.designation, e.salary);
  });

  // Seed general channel
  const chanId = uuidv4();
  db.prepare(`INSERT OR IGNORE INTO channels (id, name, type, created_by, members, description)
    VALUES (?, 'general', 'public', ?, '[]', 'Company-wide announcements')`)
    .run(chanId, adminId);

  console.log('✅ Database seeded with initial data');
}
seedAdmin();

// ── Middleware ────────────────────────────────────────────────────────────
app.use(cors({ origin: (origin, cb) => cb(null, true), credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Auth middleware
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

function log(userId, action, entityType, entityId, details) {
  db.prepare('INSERT INTO activity_log (id, user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?, ?)')
    .run(uuidv4(), userId, action, entityType, entityId, details ? JSON.stringify(details) : null);
}

function notify(userId, type, title, body, link) {
  const notifId = uuidv4();
  db.prepare('INSERT INTO notifications (id, user_id, type, title, body, link) VALUES (?, ?, ?, ?, ?, ?)')
    .run(notifId, userId, type, title, body, link);
  io.to(`user:${userId}`).emit('notification', { id: notifId, type, title, body, link });
}

// ── File Upload Config ────────────────────────────────────────────────────
const storageEngine = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = req.uploadFolder || 'files';
    cb(null, path.join(UPLOADS_DIR, folder));
  },
  filename: (req, file, cb) => {
    const unique = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, unique);
  }
});
const upload = multer({
  storage: storageEngine,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB per file
  fileFilter: (req, file, cb) => {
    const blocked = ['.exe', '.bat', '.cmd', '.sh', '.php'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (blocked.includes(ext)) return cb(new Error('File type not allowed'));
    cb(null, true);
  }
});

// ── ROUTES ────────────────────────────────────────────────────────────────

// ─ Auth ──────────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ? AND status = ?').get(email, 'active');
  if (!user || !bcrypt.compareSync(password, user.password_hash))
    return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ id: user.id, role: user.role, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  const { password_hash, ...safeUser } = user;
  log(user.id, 'login', 'auth', user.id);
  res.json({ token, user: safeUser });
});

app.post('/api/auth/register', auth, adminOnly, (req, res) => {
  const { name, email, password, role = 'employee', department, designation, salary_base = 0, hired_date } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, password required' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Email already exists' });
  const id = uuidv4();
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(`INSERT INTO users (id, name, email, password_hash, role, department, designation, salary_base, hired_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, name, email, hash, role, department, designation, salary_base, hired_date || new Date().toISOString().split('T')[0]);
  log(req.user.id, 'create_user', 'user', id, { name, email, role });
  notify(id, 'welcome', 'Welcome to WorkOS!', `Your account has been created. Login with ${email}`, '/dashboard');
  res.status(201).json({ id, message: 'User created' });
});

app.get('/api/auth/me', auth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  const { password_hash, ...safe } = user;
  res.json(safe);
});

app.put('/api/auth/change-password', auth, (req, res) => {
  const { current, newPassword } = req.body;
  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(current, user.password_hash)) return res.status(400).json({ error: 'Current password wrong' });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), req.user.id);
  res.json({ message: 'Password changed' });
});

// ─ Users / Employees ─────────────────────────────────────────────────────
app.get('/api/users', auth, (req, res) => {
  const { department, role, status, search, page = 1, limit = 50 } = req.query;
  let sql = 'SELECT id, name, email, role, department, designation, phone, avatar_url, status, hired_date, salary_base, storage_used FROM users WHERE 1=1';
  const params = [];
  if (department) { sql += ' AND department = ?'; params.push(department); }
  if (role) { sql += ' AND role = ?'; params.push(role); }
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (search) { sql += ' AND (name LIKE ? OR email LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY name LIMIT ? OFFSET ?';
  params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
  const users = db.prepare(sql).all(...params);
  const total = db.prepare('SELECT COUNT(*) as count FROM users WHERE status != "deleted"').get().count;
  res.json({ users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
});

app.get('/api/users/:id', auth, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, department, designation, phone, bio, avatar_url, status, theme, accent_color, sidebar_collapsed, dashboard_layout, hired_date, salary_base, storage_used FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(user);
});

app.put('/api/users/:id', auth, (req, res) => {
  if (req.user.id !== req.params.id && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Forbidden' });
  const allowed = ['name', 'phone', 'bio', 'department', 'designation', 'theme', 'accent_color', 'sidebar_collapsed', 'dashboard_layout'];
  if (req.user.role === 'admin') allowed.push('salary_base', 'status', 'hired_date', 'role');
  const updates = Object.keys(req.body).filter(k => allowed.includes(k));
  if (!updates.length) return res.status(400).json({ error: 'No valid fields' });
  const sql = `UPDATE users SET ${updates.map(k => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`;
  db.prepare(sql).run(...updates.map(k => req.body[k]), req.params.id);
  log(req.user.id, 'update_user', 'user', req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/users/:id', auth, adminOnly, (req, res) => {
  db.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(req.params.id);
  log(req.user.id, 'deactivate_user', 'user', req.params.id);
  res.json({ message: 'Deactivated' });
});

// Avatar upload
app.post('/api/users/:id/avatar', auth, (req, res, next) => {
  if (req.user.id !== req.params.id && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Forbidden' });
  req.uploadFolder = 'avatars';
  next();
}, upload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const url = `/uploads/avatars/${req.file.filename}`;
  const old = db.prepare('SELECT avatar_url FROM users WHERE id = ?').get(req.params.id)?.avatar_url;
  if (old) {
    const oldPath = path.join(UPLOADS_DIR, old.replace('/uploads/', ''));
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }
  db.prepare('UPDATE users SET avatar_url = ? WHERE id = ?').run(url, req.params.id);
  res.json({ url });
});

// ─ Departments ───────────────────────────────────────────────────────────
app.get('/api/departments', auth, (req, res) => {
  const depts = db.prepare('SELECT d.*, u.name as manager_name FROM departments d LEFT JOIN users u ON d.manager_id = u.id').all();
  res.json(depts);
});

app.post('/api/departments', auth, adminOnly, (req, res) => {
  const { name, manager_id, budget } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO departments (id, name, manager_id, budget) VALUES (?, ?, ?, ?)').run(id, name, manager_id, budget || 0);
  res.status(201).json({ id });
});

// ─ Tasks ─────────────────────────────────────────────────────────────────
app.get('/api/tasks', auth, (req, res) => {
  const { assignee_id, status, priority, project, page = 1, limit = 100 } = req.query;
  let sql = `SELECT t.*, u1.name as assignee_name, u1.avatar_url as assignee_avatar,
    u2.name as reporter_name FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.reporter_id = u2.id WHERE 1=1`;
  const params = [];
  if (assignee_id) { sql += ' AND t.assignee_id = ?'; params.push(assignee_id); }
  if (status) { sql += ' AND t.status = ?'; params.push(status); }
  if (priority) { sql += ' AND t.priority = ?'; params.push(priority); }
  if (project) { sql += ' AND t.project LIKE ?'; params.push(`%${project}%`); }
  if (req.user.role !== 'admin') { sql += ' AND (t.assignee_id = ? OR t.reporter_id = ?)'; params.push(req.user.id, req.user.id); }
  sql += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/tasks', auth, (req, res) => {
  const { title, description, assignee_id, project, status = 'todo', priority = 'medium', due_date, ai_label, tags } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO tasks (id, title, description, assignee_id, reporter_id, project, status, priority, due_date, ai_label, tags)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, title, description, assignee_id, req.user.id, project, status, priority, due_date, ai_label, JSON.stringify(tags || []));
  log(req.user.id, 'create_task', 'task', id, { title });
  if (assignee_id && assignee_id !== req.user.id)
    notify(assignee_id, 'task', `New task assigned: ${title}`, description, `/tasks/${id}`);
  res.status(201).json({ id });
});

app.put('/api/tasks/:id', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  const allowed = ['title', 'description', 'assignee_id', 'project', 'status', 'priority', 'due_date', 'ai_label', 'tags'];
  const updates = Object.keys(req.body).filter(k => allowed.includes(k));
  if (!updates.length) return res.status(400).json({ error: 'No valid fields' });
  const sql = `UPDATE tasks SET ${updates.map(k => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`;
  const vals = updates.map(k => k === 'tags' ? JSON.stringify(req.body[k]) : req.body[k]);
  db.prepare(sql).run(...vals, req.params.id);
  log(req.user.id, 'update_task', 'task', req.params.id, { fields: updates });
  // Real-time update
  io.emit('task:updated', { id: req.params.id, updates: req.body });
  res.json({ message: 'Updated' });
});

app.delete('/api/tasks/:id', auth, (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  io.emit('task:deleted', { id: req.params.id });
  res.json({ message: 'Deleted' });
});

app.get('/api/tasks/:id/comments', auth, (req, res) => {
  const comments = db.prepare(`SELECT c.*, u.name as author_name, u.avatar_url FROM task_comments c
    JOIN users u ON c.author_id = u.id WHERE c.task_id = ? ORDER BY c.created_at`).all(req.params.id);
  res.json(comments);
});

app.post('/api/tasks/:id/comments', auth, (req, res) => {
  const { body } = req.body;
  if (!body) return res.status(400).json({ error: 'Body required' });
  const id = uuidv4();
  db.prepare('INSERT INTO task_comments (id, task_id, author_id, body) VALUES (?, ?, ?, ?)').run(id, req.params.id, req.user.id, body);
  io.emit('task:comment', { task_id: req.params.id, comment: { id, body, author_id: req.user.id, created_at: new Date().toISOString() } });
  res.status(201).json({ id });
});

// ─ Attendance ─────────────────────────────────────────────────────────────
app.get('/api/attendance', auth, (req, res) => {
  const { user_id, date, month, year } = req.query;
  const targetId = (req.user.role === 'admin' && user_id) ? user_id : req.user.id;
  let sql = `SELECT a.*, u.name, u.avatar_url FROM attendance a JOIN users u ON a.user_id = u.id WHERE 1=1`;
  const params = [];
  if (req.user.role !== 'admin') { sql += ' AND a.user_id = ?'; params.push(req.user.id); }
  else if (user_id) { sql += ' AND a.user_id = ?'; params.push(user_id); }
  if (date) { sql += ' AND a.date = ?'; params.push(date); }
  if (month && year) { sql += ' AND strftime("%m", a.date) = ? AND strftime("%Y", a.date) = ?'; params.push(month.padStart(2, '0'), year); }
  sql += ' ORDER BY a.date DESC LIMIT 500';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/attendance/check-in', auth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const exists = db.prepare('SELECT id FROM attendance WHERE user_id = ? AND date = ?').get(req.user.id, today);
  if (exists) return res.status(409).json({ error: 'Already checked in today' });
  const id = uuidv4();
  const now = new Date().toISOString();
  const hour = new Date().getHours();
  const status = hour >= 10 ? 'late' : 'present';
  db.prepare('INSERT INTO attendance (id, user_id, date, check_in, status) VALUES (?, ?, ?, ?, ?)').run(id, req.user.id, today, now, status);
  io.emit('attendance:update', { user_id: req.user.id, status, check_in: now });
  res.json({ id, check_in: now, status });
});

app.post('/api/attendance/check-out', auth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const record = db.prepare('SELECT id FROM attendance WHERE user_id = ? AND date = ?').get(req.user.id, today);
  if (!record) return res.status(404).json({ error: 'No check-in found' });
  const now = new Date().toISOString();
  db.prepare('UPDATE attendance SET check_out = ? WHERE id = ?').run(now, record.id);
  res.json({ check_out: now });
});

app.post('/api/attendance', auth, adminOnly, (req, res) => {
  const { user_id, date, status, check_in, check_out, notes } = req.body;
  const id = uuidv4();
  db.prepare('INSERT OR REPLACE INTO attendance (id, user_id, date, check_in, check_out, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, user_id, date, check_in, check_out, status, notes);
  res.status(201).json({ id });
});

// ─ Leave ──────────────────────────────────────────────────────────────────
app.get('/api/leave', auth, (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const sql = isAdmin
    ? 'SELECT l.*, u.name, u.avatar_url, u.department FROM leave_requests l JOIN users u ON l.user_id = u.id ORDER BY l.created_at DESC'
    : 'SELECT * FROM leave_requests WHERE user_id = ? ORDER BY created_at DESC';
  res.json(isAdmin ? db.prepare(sql).all() : db.prepare(sql).all(req.user.id));
});

app.post('/api/leave', auth, (req, res) => {
  const { type, start_date, end_date, reason } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO leave_requests (id, user_id, type, start_date, end_date, reason) VALUES (?, ?, ?, ?, ?, ?)').run(id, req.user.id, type, start_date, end_date, reason);
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all();
  admins.forEach(a => notify(a.id, 'leave', `Leave request from ${req.user.name}`, `${type} leave: ${start_date} to ${end_date}`, '/hr/leave'));
  res.status(201).json({ id });
});

app.put('/api/leave/:id', auth, adminOnly, (req, res) => {
  const { status } = req.body;
  const leave = db.prepare('SELECT * FROM leave_requests WHERE id = ?').get(req.params.id);
  if (!leave) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE leave_requests SET status = ?, approved_by = ? WHERE id = ?').run(status, req.user.id, req.params.id);
  notify(leave.user_id, 'leave', `Leave ${status}`, `Your leave request has been ${status}`, '/leave');
  res.json({ message: 'Updated' });
});

// ─ Internal Mail ──────────────────────────────────────────────────────────
app.get('/api/mail', auth, (req, res) => {
  const { folder = 'inbox', page = 1, limit = 50 } = req.query;
  let sql, params;
  if (folder === 'inbox') {
    sql = `SELECT m.*, u.name as from_name, u.avatar_url as from_avatar FROM mail m
      LEFT JOIN users u ON m.from_id = u.id
      WHERE json_each.value = ? AND (m.folder = 'inbox' OR m.folder IS NULL)
      AND m.id IN (SELECT m2.id FROM mail m2, json_each(m2.to_ids) WHERE json_each.value = ?)
      ORDER BY m.created_at DESC LIMIT ? OFFSET ?`;
    params = [req.user.id, req.user.id, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)];
    // Simpler approach
    const mails = db.prepare(`SELECT m.*, u.name as from_name, u.avatar_url as from_avatar FROM mail m
      LEFT JOIN users u ON m.from_id = u.id
      WHERE m.to_ids LIKE ? ORDER BY m.created_at DESC LIMIT ? OFFSET ?`)
      .all(`%${req.user.id}%`, parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
    return res.json(mails);
  } else if (folder === 'sent') {
    const mails = db.prepare(`SELECT m.*, u.name as from_name FROM mail m
      LEFT JOIN users u ON m.from_id = u.id
      WHERE m.from_id = ? ORDER BY m.created_at DESC LIMIT ? OFFSET ?`)
      .all(req.user.id, parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
    return res.json(mails);
  }
  res.json([]);
});

app.post('/api/mail', auth, (req, res) => {
  const { to_ids, cc_ids = [], subject, body, attachments = [], is_draft = false } = req.body;
  if (!to_ids?.length || !subject || !body) return res.status(400).json({ error: 'to, subject, body required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO mail (id, from_id, to_ids, cc_ids, subject, body, folder, attachments)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, req.user.id, JSON.stringify(to_ids), JSON.stringify(cc_ids), subject, body, is_draft ? 'drafts' : 'sent', JSON.stringify(attachments));
  if (!is_draft) {
    to_ids.forEach(toId => {
      notify(toId, 'mail', `New mail: ${subject}`, `From ${req.user.name}`, `/mail/${id}`);
      io.to(`user:${toId}`).emit('mail:new', { id, subject, from: req.user.name });
    });
  }
  log(req.user.id, 'send_mail', 'mail', id, { to: to_ids, subject });
  res.status(201).json({ id });
});

app.put('/api/mail/:id/read', auth, (req, res) => {
  db.prepare('UPDATE mail SET is_read = 1 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Marked read' });
});

app.put('/api/mail/:id/star', auth, (req, res) => {
  const m = db.prepare('SELECT is_starred FROM mail WHERE id = ?').get(req.params.id);
  db.prepare('UPDATE mail SET is_starred = ? WHERE id = ?').run(m?.is_starred ? 0 : 1, req.params.id);
  res.json({ starred: !m?.is_starred });
});

app.delete('/api/mail/:id', auth, (req, res) => {
  db.prepare('UPDATE mail SET folder = "trash" WHERE id = ?').run(req.params.id);
  res.json({ message: 'Moved to trash' });
});

// Mail attachments
app.post('/api/mail/attachment', auth, (req, res, next) => {
  req.uploadFolder = 'mail-attachments';
  next();
}, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  res.json({ url: `/uploads/mail-attachments/${req.file.filename}`, name: req.file.originalname, size: req.file.size });
});

// ─ Chat ──────────────────────────────────────────────────────────────────
app.get('/api/channels', auth, (req, res) => {
  const channels = db.prepare(`SELECT c.*, u.name as creator_name,
    (SELECT COUNT(*) FROM messages m WHERE m.channel_id = c.id) as message_count
    FROM channels c LEFT JOIN users u ON c.created_by = u.id
    WHERE c.type = 'public' OR c.members LIKE ? OR c.created_by = ?
    ORDER BY c.created_at`)
    .all(`%${req.user.id}%`, req.user.id);
  res.json(channels);
});

app.post('/api/channels', auth, (req, res) => {
  const { name, type = 'public', members = [], description } = req.body;
  const id = uuidv4();
  const allMembers = [...new Set([...members, req.user.id])];
  db.prepare('INSERT INTO channels (id, name, type, created_by, members, description) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, name, type, req.user.id, JSON.stringify(allMembers), description);
  res.status(201).json({ id });
});

app.get('/api/channels/:id/messages', auth, (req, res) => {
  const { before, limit = 50 } = req.query;
  let sql = `SELECT m.*, u.name as sender_name, u.avatar_url as sender_avatar
    FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.channel_id = ?`;
  const params = [req.params.id];
  if (before) { sql += ' AND m.created_at < ?'; params.push(before); }
  sql += ' ORDER BY m.created_at DESC LIMIT ?';
  params.push(parseInt(limit));
  const msgs = db.prepare(sql).all(...params).reverse();
  res.json(msgs);
});

app.post('/api/channels/:id/messages', auth, (req, res) => {
  const { body, type = 'text' } = req.body;
  if (!body) return res.status(400).json({ error: 'Body required' });
  const id = uuidv4();
  const now = new Date().toISOString();
  db.prepare('INSERT INTO messages (id, channel_id, sender_id, body, type, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, req.params.id, req.user.id, body, type, now);
  const msg = { id, channel_id: req.params.id, sender_id: req.user.id, sender_name: req.user.name, body, type, created_at: now };
  io.to(`channel:${req.params.id}`).emit('message', msg);
  res.status(201).json(msg);
});

// Direct messages — create or get DM channel
app.post('/api/dm', auth, (req, res) => {
  const { user_id } = req.body;
  const members = [req.user.id, user_id].sort();
  const existing = db.prepare(`SELECT * FROM channels WHERE type = 'direct' AND members = ?`).get(JSON.stringify(members));
  if (existing) return res.json(existing);
  const id = uuidv4();
  db.prepare('INSERT INTO channels (id, type, created_by, members) VALUES (?, "direct", ?, ?)').run(id, req.user.id, JSON.stringify(members));
  res.status(201).json({ id });
});

// ─ SOPs ──────────────────────────────────────────────────────────────────
const SOP_CHECKS = [
  { pattern: /(?:shall|must|will)\s+not/gi, label: 'double_negative', severity: 'warning', message: 'Potential double negative — clarify intent' },
  { pattern: /(?:etc|and so on|and so forth)/gi, label: 'vague_language', severity: 'warning', message: 'Vague language — be specific about what is included' },
  { pattern: /(?:asap|as soon as possible)/gi, label: 'vague_timeline', severity: 'error', message: 'Vague timeline — specify exact duration or deadline' },
  { pattern: /(?:someone|anyone|somebody)/gi, label: 'undefined_owner', severity: 'error', message: 'Undefined responsibility owner — assign to a specific role' },
  { pattern: /(?:maybe|might|could possibly)/gi, label: 'ambiguous_action', severity: 'warning', message: 'Ambiguous action — use definitive language (must, shall, will)' },
  { pattern: /(?:step \d+:?\s*$)/gim, label: 'empty_step', severity: 'error', message: 'Empty step detected — all steps must have content' },
  { pattern: /.{500,}/g, label: 'long_sentence', severity: 'info', message: 'Very long sentence detected — consider breaking into shorter steps' },
  { pattern: /(?:click here|see above|refer to below)/gi, label: 'broken_reference', severity: 'warning', message: 'Ambiguous reference — use specific section or document names' },
  { pattern: /(?:password|credentials|secret)\s*=\s*\S+/gi, label: 'hardcoded_secret', severity: 'critical', message: 'Hardcoded credentials detected — remove immediately' },
];

function analyzeSOP(content) {
  const flags = [];
  SOP_CHECKS.forEach(check => {
    const matches = [...content.matchAll(check.pattern)];
    matches.forEach(m => {
      flags.push({
        id: uuidv4(),
        label: check.label,
        severity: check.severity,
        message: check.message,
        excerpt: m[0].substring(0, 80),
        position: m.index
      });
    });
  });
  // Word count
  const words = content.split(/\s+/).filter(Boolean).length;
  if (words < 50) flags.push({ id: uuidv4(), label: 'too_short', severity: 'warning', message: 'SOP seems too short — typical SOPs have 200+ words', position: 0 });
  // Check for numbered steps
  if (!/\d+\.\s/.test(content)) flags.push({ id: uuidv4(), label: 'no_steps', severity: 'info', message: 'No numbered steps found — consider structuring as step-by-step', position: 0 });
  return flags;
}

app.get('/api/sops', auth, (req, res) => {
  const { department, status, search } = req.query;
  let sql = `SELECT s.*, u1.name as author_name, u2.name as approver_name
    FROM sops s LEFT JOIN users u1 ON s.author_id = u1.id
    LEFT JOIN users u2 ON s.approved_by = u2.id WHERE 1=1`;
  const params = [];
  if (department) { sql += ' AND s.department = ?'; params.push(department); }
  if (status) { sql += ' AND s.status = ?'; params.push(status); }
  if (search) { sql += ' AND (s.title LIKE ? OR s.content LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY s.updated_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/sops/:id', auth, (req, res) => {
  const sop = db.prepare(`SELECT s.*, u1.name as author_name, u2.name as approver_name
    FROM sops s LEFT JOIN users u1 ON s.author_id = u1.id
    LEFT JOIN users u2 ON s.approved_by = u2.id WHERE s.id = ?`).get(req.params.id);
  if (!sop) return res.status(404).json({ error: 'Not found' });
  const versions = db.prepare('SELECT * FROM sop_versions WHERE sop_id = ? ORDER BY created_at DESC').all(req.params.id);
  res.json({ ...sop, versions });
});

app.post('/api/sops', auth, (req, res) => {
  const { title, category, department, content = '', tags = [], version = '1.0' } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  const id = uuidv4();
  const flags = analyzeSOP(content);
  db.prepare(`INSERT INTO sops (id, title, category, department, content, tags, version, status, author_id, error_flags)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`)
    .run(id, title, category, department, content, JSON.stringify(tags), version, req.user.id, JSON.stringify(flags));
  log(req.user.id, 'create_sop', 'sop', id, { title });
  res.status(201).json({ id, flags });
});

app.put('/api/sops/:id', auth, (req, res) => {
  const sop = db.prepare('SELECT * FROM sops WHERE id = ?').get(req.params.id);
  if (!sop) return res.status(404).json({ error: 'Not found' });
  const { title, content, category, department, status, tags, version } = req.body;
  const flags = content ? analyzeSOP(content) : JSON.parse(sop.error_flags || '[]');
  // Save version history
  if (content && content !== sop.content) {
    db.prepare('INSERT INTO sop_versions (id, sop_id, version, content, changed_by, change_notes) VALUES (?, ?, ?, ?, ?, ?)')
      .run(uuidv4(), req.params.id, sop.version, sop.content, req.user.id, req.body.change_notes || '');
  }
  db.prepare(`UPDATE sops SET title = COALESCE(?, title), content = COALESCE(?, content),
    category = COALESCE(?, category), department = COALESCE(?, department),
    status = COALESCE(?, status), tags = COALESCE(?, tags), version = COALESCE(?, version),
    error_flags = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(title, content, category, department, status, tags ? JSON.stringify(tags) : null, version, JSON.stringify(flags), req.params.id);
  res.json({ message: 'Updated', flags });
});

app.post('/api/sops/:id/analyze', auth, (req, res) => {
  const sop = db.prepare('SELECT content FROM sops WHERE id = ?').get(req.params.id);
  if (!sop) return res.status(404).json({ error: 'Not found' });
  const flags = analyzeSOP(sop.content);
  db.prepare('UPDATE sops SET error_flags = ? WHERE id = ?').run(JSON.stringify(flags), req.params.id);
  res.json({ flags });
});

app.delete('/api/sops/:id', auth, adminOnly, (req, res) => {
  db.prepare('DELETE FROM sops WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ─ File Storage ───────────────────────────────────────────────────────────
app.get('/api/files', auth, (req, res) => {
  const { folder_path = '/', shared } = req.query;
  if (shared) {
    const files = db.prepare('SELECT f.*, u.name as owner_name FROM files f JOIN users u ON f.owner_id = u.id WHERE f.is_shared = 1 OR f.shared_with LIKE ? ORDER BY f.created_at DESC').all(`%${req.user.id}%`);
    return res.json(files);
  }
  const files = db.prepare('SELECT * FROM files WHERE owner_id = ? AND folder_path = ? ORDER BY created_at DESC').all(req.user.id, folder_path);
  const folders = db.prepare('SELECT * FROM folders WHERE owner_id = ? AND parent_path = ? ORDER BY name').all(req.user.id, folder_path);
  const usage = db.prepare('SELECT SUM(size) as total FROM files WHERE owner_id = ?').get(req.user.id);
  res.json({ files, folders, storage_used: usage?.total || 0, storage_limit: MAX_STORAGE_PER_USER });
});

app.post('/api/files/upload', auth, (req, res, next) => {
  req.uploadFolder = 'files';
  next();
}, upload.array('files', 20), async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: 'No files' });
  const user = db.prepare('SELECT storage_used FROM users WHERE id = ?').get(req.user.id);
  const totalSize = req.files.reduce((a, f) => a + f.size, 0);
  if ((user.storage_used || 0) + totalSize > MAX_STORAGE_PER_USER)
    return res.status(413).json({ error: 'Storage limit exceeded (2GB)' });

  const folder_path = req.body.folder_path || '/';
  const saved = req.files.map(file => {
    const id = uuidv4();
    db.prepare('INSERT INTO files (id, owner_id, name, original_name, path, size, mime_type, folder_path) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, req.user.id, file.filename, file.originalname, `/uploads/files/${file.filename}`, file.size, file.mimetype, folder_path);
    return { id, name: file.originalname, url: `/uploads/files/${file.filename}`, size: file.size };
  });
  db.prepare('UPDATE users SET storage_used = storage_used + ? WHERE id = ?').run(totalSize, req.user.id);
  res.json(saved);
});

app.post('/api/files/folder', auth, (req, res) => {
  const { name, parent_path = '/' } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const id = uuidv4();
  const folderPath = parent_path === '/' ? `/${name}` : `${parent_path}/${name}`;
  db.prepare('INSERT INTO folders (id, owner_id, name, parent_path, path) VALUES (?, ?, ?, ?, ?)').run(id, req.user.id, name, parent_path, folderPath);
  res.status(201).json({ id, path: folderPath });
});

app.delete('/api/files/:id', auth, (req, res) => {
  const file = db.prepare('SELECT * FROM files WHERE id = ? AND owner_id = ?').get(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'Not found' });
  const filePath = path.join(UPLOADS_DIR, 'files', file.name);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  db.prepare('DELETE FROM files WHERE id = ?').run(req.params.id);
  db.prepare('UPDATE users SET storage_used = MAX(0, storage_used - ?) WHERE id = ?').run(file.size, req.user.id);
  res.json({ message: 'Deleted' });
});

app.put('/api/files/:id/share', auth, (req, res) => {
  const { shared_with = [], is_shared = false } = req.body;
  db.prepare('UPDATE files SET is_shared = ?, shared_with = ? WHERE id = ? AND owner_id = ?')
    .run(is_shared ? 1 : 0, JSON.stringify(shared_with), req.params.id, req.user.id);
  res.json({ message: 'Sharing updated' });
});

// ─ Vendors ───────────────────────────────────────────────────────────────
app.get('/api/vendors', auth, (req, res) => {
  const { type, status, search } = req.query;
  let sql = 'SELECT v.*, u.name as created_by_name FROM vendors v LEFT JOIN users u ON v.created_by = u.id WHERE 1=1';
  const params = [];
  if (type) { sql += ' AND v.type = ?'; params.push(type); }
  if (status) { sql += ' AND v.contract_status = ?'; params.push(status); }
  if (search) { sql += ' AND (v.name LIKE ? OR v.contact_name LIKE ? OR v.contact_email LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  sql += ' ORDER BY v.created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/vendors/:id', auth, (req, res) => {
  const vendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(req.params.id);
  if (!vendor) return res.status(404).json({ error: 'Not found' });
  const interactions = db.prepare('SELECT vi.*, u.name as logged_by_name FROM vendor_interactions vi JOIN users u ON vi.logged_by = u.id WHERE vi.vendor_id = ? ORDER BY vi.created_at DESC').all(req.params.id);
  res.json({ ...vendor, interactions });
});

app.post('/api/vendors', auth, (req, res) => {
  const { name, type, contact_name, contact_email, contact_phone, website, contract_status, integration_status, notes, tags } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO vendors (id, name, type, contact_name, contact_email, contact_phone, website, contract_status, integration_status, notes, tags, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, name, type, contact_name, contact_email, contact_phone, website, contract_status || 'pending', integration_status || 'not_integrated', notes, JSON.stringify(tags || []), req.user.id);
  log(req.user.id, 'create_vendor', 'vendor', id, { name });
  res.status(201).json({ id });
});

app.put('/api/vendors/:id', auth, (req, res) => {
  const allowed = ['name', 'type', 'contact_name', 'contact_email', 'contact_phone', 'website', 'contract_status', 'integration_status', 'notes', 'tags', 'documents'];
  const updates = Object.keys(req.body).filter(k => allowed.includes(k));
  if (!updates.length) return res.status(400).json({ error: 'No valid fields' });
  const sql = `UPDATE vendors SET ${updates.map(k => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`;
  const vals = updates.map(k => ['tags', 'documents'].includes(k) ? JSON.stringify(req.body[k]) : req.body[k]);
  db.prepare(sql).run(...vals, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/vendors/:id', auth, adminOnly, (req, res) => {
  db.prepare('DELETE FROM vendors WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

app.post('/api/vendors/:id/interactions', auth, (req, res) => {
  const { type, subject, notes, date, attachments } = req.body;
  if (!notes) return res.status(400).json({ error: 'Notes required' });
  const id = uuidv4();
  db.prepare('INSERT INTO vendor_interactions (id, vendor_id, logged_by, type, subject, notes, attachments, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, req.params.id, req.user.id, type, subject, notes, JSON.stringify(attachments || []), date || new Date().toISOString().split('T')[0]);
  db.prepare("UPDATE vendors SET updated_at = datetime('now') WHERE id = ?").run(req.params.id);
  res.status(201).json({ id });
});

// ─ Finance ───────────────────────────────────────────────────────────────
app.get('/api/finance/transactions', auth, adminOnly, (req, res) => {
  const { type, category, from, to, page = 1 } = req.query;
  let sql = 'SELECT t.*, u.name as recorded_by_name FROM transactions t LEFT JOIN users u ON t.recorded_by = u.id WHERE 1=1';
  const params = [];
  if (type) { sql += ' AND t.type = ?'; params.push(type); }
  if (category) { sql += ' AND t.category = ?'; params.push(category); }
  if (from) { sql += ' AND t.date >= ?'; params.push(from); }
  if (to) { sql += ' AND t.date <= ?'; params.push(to); }
  sql += ' ORDER BY t.date DESC LIMIT 200 OFFSET ?';
  params.push((parseInt(page) - 1) * 200);
  const rows = db.prepare(sql).all(...params);
  const summary = db.prepare(`SELECT
    SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as total_income,
    SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as total_expense
    FROM transactions`).get();
  res.json({ transactions: rows, summary });
});

app.post('/api/finance/transactions', auth, adminOnly, (req, res) => {
  const { type, amount, category, description, reference, date } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO transactions (id, type, amount, category, description, reference, recorded_by, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, type, amount, category, description, reference, req.user.id, date || new Date().toISOString().split('T')[0]);
  res.status(201).json({ id });
});

app.get('/api/finance/invoices', auth, adminOnly, (req, res) => {
  res.json(db.prepare('SELECT i.*, u.name as created_by_name FROM invoices i LEFT JOIN users u ON i.created_by = u.id ORDER BY i.created_at DESC').all());
});

app.post('/api/finance/invoices', auth, adminOnly, (req, res) => {
  const { client_name, amount, due_date, description } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO invoices (id, client_name, amount, due_date, description, created_by) VALUES (?, ?, ?, ?, ?, ?)').run(id, client_name, amount, due_date, description, req.user.id);
  res.status(201).json({ id });
});

app.put('/api/finance/invoices/:id', auth, adminOnly, (req, res) => {
  const { status, paid_at } = req.body;
  db.prepare('UPDATE invoices SET status = ?, paid_at = ? WHERE id = ?').run(status, paid_at, req.params.id);
  if (status === 'paid') {
    const inv = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
    if (inv) db.prepare('INSERT INTO transactions (id, type, amount, category, description, recorded_by, date) VALUES (?, "income", ?, "Invoice Payment", ?, ?, ?)')
      .run(uuidv4(), inv.amount, `Invoice from ${inv.client_name}`, req.user.id, paid_at || new Date().toISOString().split('T')[0]);
  }
  res.json({ message: 'Updated' });
});

// Payroll
app.get('/api/finance/payroll', auth, adminOnly, (req, res) => {
  res.json(db.prepare('SELECT pr.*, u.name as run_by_name FROM payroll_runs pr LEFT JOIN users u ON pr.run_by = u.id ORDER BY pr.created_at DESC').all());
});

app.post('/api/finance/payroll', auth, adminOnly, (req, res) => {
  const { period_month, period_year } = req.body;
  const existing = db.prepare('SELECT id FROM payroll_runs WHERE period_month = ? AND period_year = ?').get(period_month, period_year);
  if (existing) return res.status(409).json({ error: 'Payroll run already exists for this period' });
  const id = uuidv4();
  const employees = db.prepare("SELECT id, salary_base FROM users WHERE role = 'employee' AND status = 'active'").all();
  let total = 0;
  employees.forEach(emp => {
    const net = emp.salary_base;
    total += net;
    db.prepare('INSERT INTO payslips (id, payroll_run_id, employee_id, base_salary, net_pay) VALUES (?, ?, ?, ?, ?)').run(uuidv4(), id, emp.id, emp.salary_base, net);
  });
  db.prepare('INSERT INTO payroll_runs (id, period_month, period_year, run_by, status, total_disbursed) VALUES (?, ?, ?, ?, "processed", ?)').run(id, period_month, period_year, req.user.id, total);
  res.status(201).json({ id, total, count: employees.length });
});

// ─ Inventory ──────────────────────────────────────────────────────────────
app.get('/api/inventory', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM inventory ORDER BY name').all());
});

app.post('/api/inventory', auth, adminOnly, (req, res) => {
  const { name, sku, category, quantity = 0, reorder_level = 10, unit_cost = 0, location } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO inventory (id, name, sku, category, quantity, reorder_level, unit_cost, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, name, sku, category, quantity, reorder_level, unit_cost, location);
  res.status(201).json({ id });
});

app.post('/api/inventory/:id/movement', auth, (req, res) => {
  const { type, quantity, reference, notes } = req.body;
  const item = db.prepare('SELECT * FROM inventory WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  const newQty = type === 'in' ? item.quantity + quantity : type === 'out' ? item.quantity - quantity : quantity;
  if (newQty < 0) return res.status(400).json({ error: 'Insufficient stock' });
  db.prepare("UPDATE inventory SET quantity = ?, updated_at = datetime('now') WHERE id = ?").run(newQty, req.params.id);
  db.prepare('INSERT INTO stock_movements (id, item_id, type, quantity, reference, notes, moved_by) VALUES (?, ?, ?, ?, ?, ?, ?)').run(uuidv4(), req.params.id, type, quantity, reference, notes, req.user.id);
  if (newQty <= item.reorder_level) {
    const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all();
    admins.forEach(a => notify(a.id, 'inventory', `Low stock: ${item.name}`, `Only ${newQty} units remaining (reorder level: ${item.reorder_level})`, '/inventory'));
  }
  res.json({ quantity: newQty });
});

// ─ Announcements ──────────────────────────────────────────────────────────
app.get('/api/announcements', auth, (req, res) => {
  const announcements = db.prepare(`SELECT a.*, u.name as author_name, u.avatar_url FROM announcements a
    LEFT JOIN users u ON a.author_id = u.id
    WHERE a.audience = 'all' OR a.audience = ?
    ORDER BY a.is_pinned DESC, a.created_at DESC LIMIT 20`)
    .all(req.user.department || '');
  res.json(announcements);
});

app.post('/api/announcements', auth, adminOnly, (req, res) => {
  const { title, body, audience = 'all', priority = 'normal', is_pinned = false } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO announcements (id, title, body, author_id, audience, priority, is_pinned) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, title, body, req.user.id, audience, priority, is_pinned ? 1 : 0);
  // Notify all
  const users = db.prepare("SELECT id FROM users WHERE status = 'active'").all();
  users.forEach(u => notify(u.id, 'announcement', title, body.substring(0, 100), '/announcements'));
  io.emit('announcement:new', { id, title, priority });
  res.status(201).json({ id });
});

// ─ Notifications ─────────────────────────────────────────────────────────
app.get('/api/notifications', auth, (req, res) => {
  const notifs = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(req.user.id);
  const unread = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id).count;
  res.json({ notifications: notifs, unread });
});

app.put('/api/notifications/read-all', auth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ message: 'All read' });
});

// ─ Analytics ─────────────────────────────────────────────────────────────
app.get('/api/analytics/overview', auth, adminOnly, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const month = today.substring(0, 7);

  const totalUsers = db.prepare("SELECT COUNT(*) as c FROM users WHERE status = 'active'").get().c;
  const totalTasks = db.prepare("SELECT COUNT(*) as c FROM tasks").get().c;
  const openTasks = db.prepare("SELECT COUNT(*) as c FROM tasks WHERE status != 'done'").get().c;
  const todayAttendance = db.prepare("SELECT COUNT(*) as c FROM attendance WHERE date = ? AND status IN ('present','late')").get(today).c;
  const monthIncome = db.prepare("SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE type='income' AND date LIKE ?").get(`${month}%`).s;
  const monthExpense = db.prepare("SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE type='expense' AND date LIKE ?").get(`${month}%`).s;
  const pendingInvoices = db.prepare("SELECT COUNT(*) as c, COALESCE(SUM(amount),0) as s FROM invoices WHERE status='pending'").get();
  const pendingLeave = db.prepare("SELECT COUNT(*) as c FROM leave_requests WHERE status='pending'").get().c;
  const tasksByStatus = db.prepare("SELECT status, COUNT(*) as count FROM tasks GROUP BY status").all();
  const tasksByPriority = db.prepare("SELECT priority, COUNT(*) as count FROM tasks GROUP BY priority").all();
  const revenueByMonth = db.prepare(`SELECT strftime('%Y-%m', date) as month,
    SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income,
    SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
    FROM transactions GROUP BY month ORDER BY month DESC LIMIT 6`).all();
  const deptWorkload = db.prepare(`SELECT u.department, COUNT(t.id) as tasks
    FROM users u LEFT JOIN tasks t ON t.assignee_id = u.id AND t.status != 'done'
    WHERE u.status = 'active' AND u.role = 'employee'
    GROUP BY u.department`).all();
  const topPerformers = db.prepare(`SELECT u.id, u.name, u.avatar_url, COUNT(t.id) as done_tasks
    FROM users u JOIN tasks t ON t.assignee_id = u.id AND t.status = 'done'
    GROUP BY u.id ORDER BY done_tasks DESC LIMIT 5`).all();
  const storageUsage = db.prepare("SELECT SUM(storage_used) as total FROM users WHERE status = 'active'").get();

  res.json({
    totalUsers, totalTasks, openTasks, todayAttendance,
    monthIncome, monthExpense, pendingInvoices, pendingLeave,
    tasksByStatus, tasksByPriority, revenueByMonth: revenueByMonth.reverse(),
    deptWorkload, topPerformers, storageUsage: storageUsage?.total || 0
  });
});

app.get('/api/analytics/employee/:id', auth, (req, res) => {
  if (req.user.id !== req.params.id && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Forbidden' });
  const month = new Date().toISOString().substring(0, 7);
  const tasks = db.prepare("SELECT status, COUNT(*) as count FROM tasks WHERE assignee_id = ? GROUP BY status").all(req.params.id);
  const attendance = db.prepare("SELECT status, COUNT(*) as count FROM attendance WHERE user_id = ? AND date LIKE ? GROUP BY status").all(req.params.id, `${month}%`);
  const payslip = db.prepare("SELECT ps.* FROM payslips ps JOIN payroll_runs pr ON ps.payroll_run_id = pr.id WHERE ps.employee_id = ? ORDER BY pr.created_at DESC LIMIT 1").get(req.params.id);
  const leave = db.prepare("SELECT type, status, COUNT(*) as count FROM leave_requests WHERE user_id = ? GROUP BY type, status").all(req.params.id);
  const storage = db.prepare("SELECT storage_used FROM users WHERE id = ?").get(req.params.id);
  res.json({ tasks, attendance, payslip, leave, storage: { used: storage?.storage_used || 0, limit: MAX_STORAGE_PER_USER } });
});

// ─ Activity log ───────────────────────────────────────────────────────────
app.get('/api/activity', auth, adminOnly, (req, res) => {
  const logs = db.prepare(`SELECT al.*, u.name, u.avatar_url FROM activity_log al
    LEFT JOIN users u ON al.user_id = u.id ORDER BY al.created_at DESC LIMIT 100`).all();
  res.json(logs);
});

// ─ Health check ───────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '1.0.0', db: 'sqlite', time: new Date().toISOString() }));

// ── Socket.io ─────────────────────────────────────────────────────────────
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Auth required'));
  try {
    socket.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', socket => {
  const user = socket.user;
  socket.join(`user:${user.id}`);
  db.prepare("UPDATE users SET updated_at = datetime('now') WHERE id = ?").run(user.id);
  io.emit('user:online', { id: user.id, name: user.name });

  socket.on('join:channel', channelId => socket.join(`channel:${channelId}`));
  socket.on('leave:channel', channelId => socket.leave(`channel:${channelId}`));

  socket.on('typing:start', ({ channel_id }) => socket.to(`channel:${channel_id}`).emit('typing:start', { user_id: user.id, user_name: user.name, channel_id }));
  socket.on('typing:stop', ({ channel_id }) => socket.to(`channel:${channel_id}`).emit('typing:stop', { user_id: user.id, channel_id }));

  socket.on('message:react', ({ message_id, emoji }) => {
    const msg = db.prepare('SELECT reactions FROM messages WHERE id = ?').get(message_id);
    if (!msg) return;
    const reactions = JSON.parse(msg.reactions || '{}');
    if (!reactions[emoji]) reactions[emoji] = [];
    const idx = reactions[emoji].indexOf(user.id);
    if (idx === -1) reactions[emoji].push(user.id);
    else reactions[emoji].splice(idx, 1);
    db.prepare('UPDATE messages SET reactions = ? WHERE id = ?').run(JSON.stringify(reactions), message_id);
    io.emit('message:react', { message_id, reactions });
  });

  socket.on('disconnect', () => {
    io.emit('user:offline', { id: user.id });
  });
});

// ── Serve built frontend in production (same process = one Railway service) ──
const FRONTEND_DIST = path.join(__dirname, 'client', 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads') && !req.path.startsWith('/socket.io')) {
      res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
    }
  });
  console.log(`🌐 Serving frontend from ${FRONTEND_DIST}`);
}

// ── Start ─────────────────────────────────────────────────────────────────
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 C1X WorkOS running on port ${PORT}`);
  console.log(`📁 Uploads: ${UPLOADS_DIR}`);
  console.log(`💾 Database: ${DB_PATH}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});
