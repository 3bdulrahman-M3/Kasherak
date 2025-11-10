import initSqlJs from 'sql.js'
import path from 'path'
import { app } from 'electron'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let db = null
let SQL = null

export async function initDatabase() {
  try {
    // Initialize sql.js
    if (!SQL) {
      SQL = await initSqlJs({
        locateFile: (file) => {
          // In production, sql.js files should be in the same directory
          return path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', file)
        }
      })
    }

    // Get user data path
    const userDataPath = app.getPath('userData')
    const dbDir = path.join(userDataPath, 'cashier-system')
    const dbPath = path.join(dbDir, 'cashier.db')

    // Create directory if it doesn't exist
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true })
    }

    // Load existing database or create new one
    if (fs.existsSync(dbPath)) {
      const buffer = fs.readFileSync(dbPath)
      db = new SQL.Database(buffer)
      console.log('Database loaded from:', dbPath)
    } else {
      db = new SQL.Database()
      createTables()
      initializeDefaultData()
      saveDatabase(dbPath)
      console.log('Database created at:', dbPath)
    }

    return db
  } catch (error) {
    console.error('Database initialization error:', error)
    throw error
  }
}

export function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

export function saveDatabase(dbPath = null) {
  if (!db) return

  if (!dbPath) {
    const userDataPath = app.getPath('userData')
    const dbDir = path.join(userDataPath, 'cashier-system')
    dbPath = path.join(dbDir, 'cashier.db')
  }

  try {
    const data = db.export()
    const buffer = Buffer.from(data)
    fs.writeFileSync(dbPath, buffer)
    console.log('Database saved to:', dbPath)
    return true
  } catch (error) {
    console.error('Error saving database:', error)
    return false
  }
}

function createTables() {
  // Branches table
  db.run(`
    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      phone TEXT,
      notes TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `)

  // Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      avatar TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `)

  // Products table
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      name TEXT NOT NULL,
      barcode TEXT,
      cost REAL DEFAULT 0,
      price REAL NOT NULL DEFAULT 0,
      quantity INTEGER DEFAULT 0,
      unit TEXT DEFAULT 'قطعة',
      category TEXT,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    )
  `)

  // Suppliers table
  db.run(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    )
  `)

  // Invoices table (Sales)
  db.run(`
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      invoice_number TEXT NOT NULL,
      customer_name TEXT,
      customer_phone TEXT,
      total_amount REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      tax REAL DEFAULT 0,
      final_amount REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      due_date TEXT,
      status TEXT DEFAULT 'completed',
      user_id INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    )
  `)

  // Invoice items table (Sales)
  db.run(`
    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL,
      unit TEXT DEFAULT 'قطعة',
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `)

  // Purchase invoices table
  db.run(`
    CREATE TABLE IF NOT EXISTS purchase_invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      invoice_number TEXT NOT NULL,
      supplier_id INTEGER,
      supplier_name TEXT,
      total_amount REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      tax REAL DEFAULT 0,
      final_amount REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'completed',
      user_id INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    )
  `)

  // Purchase invoice items table
  db.run(`
    CREATE TABLE IF NOT EXISTS purchase_invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_invoice_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL,
      unit TEXT DEFAULT 'قطعة',
      FOREIGN KEY (purchase_invoice_id) REFERENCES purchase_invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `)

  // Debts table
  db.run(`
    CREATE TABLE IF NOT EXISTS debts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      total_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      invoice_id INTEGER,
      due_date TEXT,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (invoice_id) REFERENCES invoices(id),
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    )
  `)

  // Payments table
  db.run(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      debt_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_date TEXT DEFAULT (datetime('now')),
      notes TEXT,
      FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE
    )
  `)

  // Withdrawals table
  db.run(`
    CREATE TABLE IF NOT EXISTS withdrawals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      category TEXT NOT NULL, -- stored as label from categories list
      amount REAL NOT NULL,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    )
  `)

  // Withdrawal categories (managed list)
  db.run(`
    CREATE TABLE IF NOT EXISTS withdrawal_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `)

  // Purchase items (managed list of items purchased)
  db.run(`
    CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      unit TEXT DEFAULT 'قطعة',
      description TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `)

  // Employees table
  db.run(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id INTEGER,
      name TEXT NOT NULL,
      phone TEXT,
      role TEXT,
      salary REAL DEFAULT 0,
      status TEXT DEFAULT 'active',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    )
  `)

  // Salaries (payments to employees)
  db.run(`
    CREATE TABLE IF NOT EXISTS salaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      pay_date TEXT DEFAULT (datetime('now')),
      period_start TEXT,
      period_end TEXT,
      notes TEXT,
      FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
    )
  `)

  // Settings table (store name, logo, etc.)
  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `)

  // Create indexes for better performance
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at);
    CREATE INDEX IF NOT EXISTS idx_purchase_invoices_created_at ON purchase_invoices(created_at);
    CREATE INDEX IF NOT EXISTS idx_purchase_invoices_supplier ON purchase_invoices(supplier_id);
    CREATE INDEX IF NOT EXISTS idx_debts_status ON debts(status);
    CREATE INDEX IF NOT EXISTS idx_withdrawals_created_at ON withdrawals(created_at);
    CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);
  `)
}

// Best-effort migration for existing databases to add missing columns
try {
  const migrateStmt1 = db.prepare("ALTER TABLE purchase_invoices ADD COLUMN paid_amount REAL DEFAULT 0")
  migrateStmt1.run([]); migrateStmt1.free()
} catch (e) {}
try {
  const migrateStmt2 = db.prepare("ALTER TABLE purchase_invoices ADD COLUMN remaining_amount REAL DEFAULT 0")
  migrateStmt2.run([]); migrateStmt2.free()
} catch (e) {}
try {
  const migrateStmt3 = db.prepare("ALTER TABLE purchase_invoices ADD COLUMN status TEXT DEFAULT 'completed'")
  migrateStmt3.run([]); migrateStmt3.free()
} catch (e) {}
try {
  const migrateStmt4 = db.prepare("ALTER TABLE users ADD COLUMN avatar TEXT")
  migrateStmt4.run([]); migrateStmt4.free()
} catch (e) {}

// Migration for branches - add branch_id to all tables
const tablesToMigrate = [
  'products',
  'suppliers', 
  'invoices',
  'purchase_invoices',
  'debts',
  'withdrawals',
  'employees'
]
tablesToMigrate.forEach(table => {
  try {
    const stmt = db.prepare(`ALTER TABLE ${table} ADD COLUMN branch_id INTEGER`)
    stmt.run([])
    stmt.free()
  } catch (e) {}
})

// Create default branch if none exists
try {
  const checkStmt = db.prepare("SELECT COUNT(*) as count FROM branches")
  checkStmt.step()
  const result = checkStmt.getAsObject({})
  checkStmt.free()
  if (result.count === 0) {
    const insertStmt = db.prepare("INSERT INTO branches (name, address, is_active) VALUES ('الفرع الرئيسي', 'العنوان الرئيسي', 1)")
    insertStmt.run([])
    insertStmt.free()
  }
} catch (e) {}

// Initialize default settings
try {
  const checkStmt = db.prepare("SELECT COUNT(*) as count FROM settings WHERE key = 'store_name'")
  checkStmt.step()
  const result = checkStmt.getAsObject({})
  checkStmt.free()
  if (result.count === 0) {
    const insertStmt = db.prepare("INSERT INTO settings (key, value) VALUES ('store_name', 'متجري')")
    insertStmt.run([])
    insertStmt.free()
  }
} catch (e) {}

function initializeDefaultData() {
  // Check if admin user exists
  const stmt = db.prepare('SELECT COUNT(*) as count FROM users WHERE username = ?')
  stmt.bind(['admin'])
  stmt.step()
  const result = stmt.getAsObject({})
  stmt.free()
  const count = result.count || 0

  if (count === 0) {
    const insertStmt = db.prepare('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)')
    insertStmt.run(['admin', 'admin123', 'مدير النظام', 'admin'])
    insertStmt.free()
    console.log('Default admin user created')
  }
}

// Helper function to convert result to objects
export function resultToObjects(result) {
  if (!result || result.length === 0) return []
  
  const columns = result.columns
  const values = result.values
  
  return values.map(row => {
    const obj = {}
    columns.forEach((col, index) => {
      obj[col] = row[index]
    })
    return obj
  })
}

// Helper function to get last insert id
export function getLastInsertId() {
  if (!db) return null
  const stmt = db.prepare('SELECT last_insert_rowid() as id')
  stmt.step()
  const result = stmt.getAsObject({})
  stmt.free()
  return result.id || null
}
