import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import { initDatabase, getDatabase, saveDatabase, resultToObjects, getLastInsertId } from './database.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let mainWindow
let db = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'default',
    backgroundColor: '#f5f5f5'
  })

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(async () => {
  // Initialize database (now async)
  try {
    db = await initDatabase()
    setupDatabaseHandlers()
  } catch (error) {
    console.error('Failed to initialize database:', error)
  }

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Helper function to execute query and return objects
function execQuery(sql, params = []) {
  if (!db) db = getDatabase()
  const stmt = db.prepare(sql)
  if (params.length > 0) {
    stmt.bind(params)
  }
  const result = stmt.getAsObject({})
  stmt.free()
  return result
}

// Helper function to execute query and return array of objects
function execQueryAll(sql, params = []) {
  if (!db) db = getDatabase()
  const stmt = db.prepare(sql)
  if (params.length > 0) {
    stmt.bind(params)
  }
  const results = []
  while (stmt.step()) {
    results.push(stmt.getAsObject({}))
  }
  stmt.free()
  return results
}

// Helper function to run SQL (INSERT/UPDATE/DELETE)
function runQuery(sql, params = []) {
  if (!db) db = getDatabase()
  const stmt = db.prepare(sql)
  stmt.run(params)
  stmt.free()
  saveDatabase() // Auto-save after modification
}

// Setup database IPC handlers
function setupDatabaseHandlers() {
  if (!db) {
    db = getDatabase()
  }

  // Products
  ipcMain.handle('db:getProducts', (event, branchId) => {
    if (branchId) {
      return execQueryAll('SELECT * FROM products WHERE branch_id = ? ORDER BY created_at DESC', [branchId])
    }
    return execQueryAll('SELECT * FROM products ORDER BY created_at DESC')
  })

  ipcMain.handle('db:addProduct', (event, product) => {
    runQuery(`
      INSERT INTO products (branch_id, name, barcode, cost, price, quantity, unit, category, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [
      product.branch_id || null,
      product.name,
      product.barcode || null,
      product.cost || 0,
      product.price || 0,
      product.quantity || 0,
      product.unit || 'قطعة',
      product.category || null,
      product.description || null
    ])
    const id = getLastInsertId()
    saveDatabase()
    return execQuery('SELECT * FROM products WHERE id = ?', [id])
  })

  ipcMain.handle('db:updateProduct', (event, id, updates) => {
    const fields = []
    const values = []
    
    Object.keys(updates).forEach(key => {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = ?`)
        values.push(updates[key])
      }
    })
    fields.push("updated_at = datetime('now')")
    values.push(id)
    
    runQuery(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, values)
    saveDatabase()
    return execQuery('SELECT * FROM products WHERE id = ?', [id])
  })

  ipcMain.handle('db:deleteProduct', (event, id) => {
    runQuery('DELETE FROM products WHERE id = ?', [id])
    saveDatabase()
    return true
  })

  // Suppliers
  ipcMain.handle('db:getSuppliers', (event, branchId) => {
    if (branchId) {
      return execQueryAll('SELECT * FROM suppliers WHERE branch_id = ? ORDER BY created_at DESC', [branchId])
    }
    return execQueryAll('SELECT * FROM suppliers ORDER BY created_at DESC')
  })

  ipcMain.handle('db:addSupplier', (event, supplier) => {
    runQuery(`
      INSERT INTO suppliers (branch_id, name, phone, email, address, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [
      supplier.branch_id || null,
      supplier.name,
      supplier.phone || null,
      supplier.email || null,
      supplier.address || null,
      supplier.notes || null
    ])
    const id = getLastInsertId()
    saveDatabase()
    return execQuery('SELECT * FROM suppliers WHERE id = ?', [id])
  })

  ipcMain.handle('db:updateSupplier', (event, id, updates) => {
    const fields = []
    const values = []
    
    Object.keys(updates).forEach(key => {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = ?`)
        values.push(updates[key])
      }
    })
    fields.push("updated_at = datetime('now')")
    values.push(id)
    
    runQuery(`UPDATE suppliers SET ${fields.join(', ')} WHERE id = ?`, values)
    return execQuery('SELECT * FROM suppliers WHERE id = ?', [id])
  })

  ipcMain.handle('db:deleteSupplier', (event, id) => {
    runQuery('DELETE FROM suppliers WHERE id = ?', [id])
    return true
  })

  ipcMain.handle('db:getSupplierTotalPurchases', (event, supplierId) => {
    try {
      const result = execQuery(`
        SELECT COALESCE(SUM(final_amount), 0) as total
        FROM purchase_invoices
        WHERE supplier_id = ?
      `, [supplierId])
      
      let total = 0
      if (result && result.total != null) {
        if (typeof result.total === 'number' && !isNaN(result.total)) {
          total = result.total
        } else {
          total = parseFloat(result.total)
          if (isNaN(total)) {
            total = 0
          }
        }
      }
      
      return total
    } catch (error) {
      console.error('Error getting supplier total purchases:', error)
      return 0
    }
  })

  // Invoices (Sales)
  ipcMain.handle('db:getInvoices', (event, branchId) => {
    let query = `
      SELECT i.*, 
        (SELECT COUNT(*) FROM invoice_items WHERE invoice_id = i.id) as items_count
      FROM invoices i
      WHERE 1=1
    `
    const params = []
    if (branchId) {
      query += ' AND i.branch_id = ?'
      params.push(branchId)
    }
    query += ' ORDER BY i.created_at DESC'
    
    const invoices = execQueryAll(query, params)
    
    // Load items for each invoice
    return invoices.map(invoice => {
      invoice.items = execQueryAll('SELECT * FROM invoice_items WHERE invoice_id = ?', [invoice.id])
      return invoice
    })
  })

  ipcMain.handle('db:getInvoiceById', (event, id) => {
    const invoice = execQuery('SELECT * FROM invoices WHERE id = ?', [id])
    if (invoice && Object.keys(invoice).length > 0) {
      invoice.items = execQueryAll('SELECT * FROM invoice_items WHERE invoice_id = ?', [id])
      return invoice
    }
    return null
  })

  ipcMain.handle('db:addInvoice', (event, invoice) => {
    const invoiceNumber = `INV-${Date.now()}`
    const now = new Date().toISOString()
    
    // Insert invoice
    runQuery(`
      INSERT INTO invoices (
        branch_id, invoice_number, customer_name, customer_phone, total_amount, 
        discount, tax, final_amount, paid_amount, remaining_amount,
        payment_method, due_date, status, user_id, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      invoice.branch_id || null,
      invoiceNumber,
      invoice.customer_name || null,
      invoice.customer_phone || null,
      invoice.total_amount || 0,
      invoice.discount || 0,
      invoice.tax || 0,
      invoice.final_amount || 0,
      invoice.paid_amount || 0,
      invoice.remaining_amount || 0,
      invoice.payment_method || 'cash',
      invoice.due_date || null,
      invoice.status || 'completed',
      invoice.user_id || 1,
      now
    ])
    
    const invoiceId = getLastInsertId()
    
    // Insert invoice items and update product quantities
    if (invoice.items && invoice.items.length > 0) {
      for (const item of invoice.items) {
        runQuery(`
          INSERT INTO invoice_items (
            invoice_id, product_id, product_name, quantity, unit_price, total_price, unit
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          invoiceId,
          item.product_id || null,
          item.product_name,
          item.quantity || 1,
          item.unit_price || 0,
          item.total_price || 0,
          item.unit || 'قطعة'
        ])
        
        // Update product quantity - subtract sold quantity (only if same branch)
        if (item.product_id) {
          const quantityToSubtract = item.quantity || 1
          runQuery('UPDATE products SET quantity = quantity - ? WHERE id = ? AND (branch_id IS NULL OR branch_id = ?)', [quantityToSubtract, item.product_id, invoice.branch_id || null])
        }
      }
    }
    
    saveDatabase()
    return execQuery('SELECT * FROM invoices WHERE id = ?', [invoiceId])
  })

  ipcMain.handle('db:updateInvoice', (event, id, invoiceData) => {
    const now = new Date().toISOString()
    
    // Update invoice
    runQuery(`
      UPDATE invoices SET
        branch_id = ?,
        customer_name = ?,
        customer_phone = ?,
        total_amount = ?,
        discount = ?,
        tax = ?,
        final_amount = ?,
        paid_amount = ?,
        remaining_amount = ?,
        payment_method = ?,
        due_date = ?,
        status = ?,
        updated_at = ?
      WHERE id = ?
    `, [
      invoiceData.branch_id || null,
      invoiceData.customer_name || null,
      invoiceData.customer_phone || null,
      invoiceData.total_amount || 0,
      invoiceData.discount || 0,
      invoiceData.tax || 0,
      invoiceData.final_amount || 0,
      invoiceData.paid_amount || 0,
      invoiceData.remaining_amount || 0,
      invoiceData.payment_method || 'cash',
      invoiceData.due_date || null,
      invoiceData.status || 'completed',
      now,
      id
    ])
    
    // Insert new items and update product quantities
    if (invoiceData.items && invoiceData.items.length > 0) {
      // First, restore quantities from old items (before deleting them)
      const oldItems = execQueryAll('SELECT * FROM invoice_items WHERE invoice_id = ?', [id])
      for (const oldItem of oldItems) {
        if (oldItem.product_id) {
          runQuery('UPDATE products SET quantity = quantity + ? WHERE id = ?', [oldItem.quantity || 0, oldItem.product_id])
        }
      }
      
      // Delete old items
      runQuery('DELETE FROM invoice_items WHERE invoice_id = ?', [id])
      
      // Insert new items and subtract quantities
      for (const item of invoiceData.items) {
        runQuery(`
          INSERT INTO invoice_items (
            invoice_id, product_id, product_name, quantity, unit_price, total_price, unit
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          item.product_id || null,
          item.product_name || '',
          item.quantity || 0,
          item.unit_price || 0,
          item.total_price || 0,
          item.unit || 'قطعة'
        ])
        
        // Update product quantity - subtract sold quantity (only if same branch)
        if (item.product_id) {
          const quantityToSubtract = item.quantity || 0
          runQuery('UPDATE products SET quantity = quantity - ? WHERE id = ? AND (branch_id IS NULL OR branch_id = ?)', [quantityToSubtract, item.product_id, invoiceData.branch_id || null])
        }
      }
    }
    
    saveDatabase()
    return execQuery('SELECT * FROM invoices WHERE id = ?', [id])
  })

  ipcMain.handle('db:deleteInvoice', (event, id) => {
    // Get items to restore product quantities
    const items = execQueryAll('SELECT * FROM invoice_items WHERE invoice_id = ?', [id])
    
    // Restore product quantities
    items.forEach(item => {
      if (item.product_id) {
        runQuery('UPDATE products SET quantity = quantity + ? WHERE id = ?', [item.quantity, item.product_id])
      }
    })

    // Remove related debts and payments (if invoice was on debt)
    const relatedDebts = execQueryAll('SELECT id FROM debts WHERE invoice_id = ?', [id])
    relatedDebts.forEach(debt => {
      // delete payments for this debt
      runQuery('DELETE FROM payments WHERE debt_id = ?', [debt.id])
    })
    // delete debts linked to this invoice
    runQuery('DELETE FROM debts WHERE invoice_id = ?', [id])
    
    // Delete invoice (cascade will delete items)
    runQuery('DELETE FROM invoices WHERE id = ?', [id])
    return true
  })

  // Purchase Invoices
  ipcMain.handle('db:getPurchaseInvoices', (event, branchId) => {
    let query = 'SELECT * FROM purchase_invoices WHERE 1=1'
    const params = []
    if (branchId) {
      query += ' AND branch_id = ?'
      params.push(branchId)
    }
    query += ' ORDER BY created_at DESC'
    
    const invoices = execQueryAll(query, params)
    
    // Load items for each invoice
    return invoices.map(invoice => {
      invoice.items = execQueryAll('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ?', [invoice.id])
      return invoice
    })
  })

  ipcMain.handle('db:getPurchaseInvoiceById', (event, id) => {
    const invoice = execQuery('SELECT * FROM purchase_invoices WHERE id = ?', [id])
    if (invoice && Object.keys(invoice).length > 0) {
      invoice.items = execQueryAll('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ?', [id])
      return invoice
    }
    return null
  })

  ipcMain.handle('db:addPurchaseInvoice', (event, invoice) => {
    const invoiceNumber = `PUR-${Date.now()}`
    const now = new Date().toISOString()
    
    // Insert purchase invoice
    runQuery(`
      INSERT INTO purchase_invoices (
        branch_id, invoice_number, supplier_id, supplier_name, total_amount,
        discount, tax, final_amount, paid_amount, remaining_amount, status,
        user_id, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      invoice.branch_id || null,
      invoiceNumber,
      invoice.supplier_id || null,
      invoice.supplier_name || null,
      invoice.total_amount || 0,
      invoice.discount || 0,
      invoice.tax || 0,
      invoice.final_amount || 0,
      invoice.paid_amount || 0,
      Math.max(0, (invoice.final_amount || 0) - (invoice.paid_amount || 0)),
      ((invoice.final_amount || 0) - (invoice.paid_amount || 0)) > 0 ? 'credit' : 'paid',
      invoice.user_id || 1,
      now
    ])
    
    const invoiceId = getLastInsertId()
    
    // Insert items and update product quantities
    if (invoice.items) {
      for (const item of invoice.items) {
        runQuery(`
          INSERT INTO purchase_invoice_items (
            purchase_invoice_id, product_id, product_name, quantity, unit_price, total_price, unit
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          invoiceId,
          item.product_id || null,
          item.product_name,
          item.quantity || 1,
          item.unit_price || 0,
          item.total_price || 0,
          item.unit || 'قطعة'
        ])
        
        // Update product quantity (add to inventory) - only if same branch
        if (item.product_id) {
          const quantityToAdd = item.quantity || 1
          runQuery('UPDATE products SET quantity = quantity + ? WHERE id = ? AND (branch_id IS NULL OR branch_id = ?)', [quantityToAdd, item.product_id, invoice.branch_id || null])
        }
      }
    }
    
    saveDatabase()
    return execQuery('SELECT * FROM purchase_invoices WHERE id = ?', [invoiceId])
  })

  // Supplier-specific purchase invoices
  ipcMain.handle('db:getSupplierPurchaseInvoices', (event, supplierId) => {
    const invoices = execQueryAll('SELECT * FROM purchase_invoices WHERE supplier_id = ? ORDER BY created_at DESC', [supplierId])
    return invoices.map(inv => {
      inv.items = execQueryAll('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ?', [inv.id])
      return inv
    })
  })

  // Purchase debts (outstanding payables)
  ipcMain.handle('db:getPurchaseDebts', (event, branchId) => {
    let query = "SELECT * FROM purchase_invoices WHERE CAST(COALESCE(remaining_amount, 0) AS REAL) > 0"
    const params = []
    if (branchId) {
      query += ' AND branch_id = ?'
      params.push(branchId)
    }
    query += ' ORDER BY created_at DESC'
    return execQueryAll(query, params)
  })

  // Update purchase invoice payment
  ipcMain.handle('db:updatePurchaseInvoicePayment', (event, invoiceId, additionalPaid) => {
    const invoice = execQuery('SELECT * FROM purchase_invoices WHERE id = ?', [invoiceId])
    if (!invoice || Object.keys(invoice).length === 0) {
      throw new Error('Invoice not found')
    }
    
    const currentPaid = parseFloat(invoice.paid_amount || 0)
    const finalAmount = parseFloat(invoice.final_amount || 0)
    const newPaid = Math.min(currentPaid + parseFloat(additionalPaid || 0), finalAmount)
    const newRemaining = Math.max(0, finalAmount - newPaid)
    const newStatus = newRemaining > 0 ? 'credit' : 'paid'
    
    runQuery(`
      UPDATE purchase_invoices 
      SET paid_amount = ?, remaining_amount = ?, status = ?
      WHERE id = ?
    `, [newPaid, newRemaining, newStatus, invoiceId])
    
    saveDatabase()
    
    return execQuery('SELECT * FROM purchase_invoices WHERE id = ?', [invoiceId])
  })

  ipcMain.handle('db:deletePurchaseInvoice', (event, id) => {
    // Get items to restore product quantities BEFORE deleting
    const items = execQueryAll('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ?', [id])
    
    // Subtract quantities from inventory (reverse what was added during purchase)
    for (const item of items) {
      if (item.product_id) {
        const quantityToSubtract = parseFloat(item.quantity || 1)
        // Get current quantity
        const product = execQuery('SELECT quantity FROM products WHERE id = ?', [item.product_id])
        if (product && Object.keys(product).length > 0) {
          const currentQuantity = parseFloat(product.quantity || 0)
          const newQuantity = Math.max(0, currentQuantity - quantityToSubtract)
          // Update product quantity (subtract what was added during purchase)
          runQuery('UPDATE products SET quantity = ? WHERE id = ?', [newQuantity, item.product_id])
        }
      }
    }
    
    // Delete purchase invoice items first (CASCADE should handle this, but explicit is better)
    runQuery('DELETE FROM purchase_invoice_items WHERE purchase_invoice_id = ?', [id])
    
    // Delete purchase invoice
    runQuery('DELETE FROM purchase_invoices WHERE id = ?', [id])
    
    saveDatabase()
    return true
  })

  // Debts
  ipcMain.handle('db:getDebts', (event, branchId) => {
    let query = 'SELECT * FROM debts WHERE 1=1'
    const params = []
    if (branchId) {
      query += ' AND branch_id = ?'
      params.push(branchId)
    }
    query += ' ORDER BY created_at DESC'
    return execQueryAll(query, params)
  })

  ipcMain.handle('db:addDebt', (event, debt) => {
    const now = new Date().toISOString()
    runQuery(`
      INSERT INTO debts (
        branch_id, customer_name, customer_phone, total_amount, paid_amount,
        remaining_amount, invoice_id, due_date, status, notes, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      debt.branch_id || null,
      debt.customer_name,
      debt.customer_phone || null,
      debt.total_amount,
      debt.paid_amount || 0,
      debt.remaining_amount || debt.total_amount,
      debt.invoice_id || null,
      debt.due_date || null,
      debt.status || 'pending',
      debt.notes || null,
      now,
      now
    ])
    const id = getLastInsertId()
    return execQuery('SELECT * FROM debts WHERE id = ?', [id])
  })

  ipcMain.handle('db:addPayment', (event, debtId, payment) => {
    const now = new Date().toISOString()
    
    // Add payment record
    runQuery(`
      INSERT INTO payments (debt_id, amount, payment_date, notes)
      VALUES (?, ?, ?, ?)
    `, [
      debtId,
      payment.amount,
      payment.payment_date || now,
      payment.notes || null
    ])
    
    // Update debt
    const debt = execQuery('SELECT * FROM debts WHERE id = ?', [debtId])
    if (debt && Object.keys(debt).length > 0) {
      const newPaidAmount = (debt.paid_amount || 0) + payment.amount
      const newRemainingAmount = debt.total_amount - newPaidAmount
      const newStatus = newRemainingAmount <= 0 ? 'paid' : 'pending'
      
      runQuery(`
        UPDATE debts 
        SET paid_amount = ?, remaining_amount = ?, status = ?, updated_at = ?
        WHERE id = ?
      `, [newPaidAmount, newRemainingAmount, newStatus, now, debtId])
      
      return execQuery('SELECT * FROM debts WHERE id = ?', [debtId])
    }
    return null
  })

  // Reports
  ipcMain.handle('db:getSalesReport', (event, startDate, endDate, branchId) => {
    let query = `
      SELECT 
        COUNT(*) as totalInvoices,
        COALESCE(SUM(final_amount), 0) as totalSales
      FROM invoices
      WHERE 1=1
    `
    const params = []
    
    if (branchId) {
      query += ' AND branch_id = ?'
      params.push(branchId)
    }
    if (startDate) {
      query += ' AND created_at >= ?'
      params.push(startDate)
    }
    if (endDate) {
      query += ' AND created_at <= ?'
      params.push(endDate)
    }

    const result = execQuery(query, params)

    // Count distinct items currently in stock (quantity > 0) with type safety - filtered by branch
    let inStockQuery = "SELECT COUNT(*) as inStockItems FROM products WHERE CAST(COALESCE(quantity, 0) AS INTEGER) > 0"
    const inStockParams = []
    if (branchId) {
      inStockQuery += ' AND branch_id = ?'
      inStockParams.push(branchId)
    }
    const inStock = execQuery(inStockQuery, inStockParams)
    
    let invoicesQuery = `
      SELECT * FROM invoices
      WHERE 1=1
    `
    const invoicesParams = []
    
    if (branchId) {
      invoicesQuery += ' AND branch_id = ?'
      invoicesParams.push(branchId)
    }
    if (startDate) {
      invoicesQuery += ' AND created_at >= ?'
      invoicesParams.push(startDate)
    }
    if (endDate) {
      invoicesQuery += ' AND created_at <= ?'
      invoicesParams.push(endDate)
    }
    invoicesQuery += ' ORDER BY created_at DESC'
    
    const invoices = execQueryAll(invoicesQuery, invoicesParams)

    // Get total withdrawals/expenses - filtered by branch
    let withdrawalsQuery = `
      SELECT COALESCE(SUM(amount), 0) as totalWithdrawals
      FROM withdrawals
      WHERE 1=1
    `
    const withdrawalsParams = []
    
    if (branchId) {
      withdrawalsQuery += ' AND branch_id = ?'
      withdrawalsParams.push(branchId)
    }
    if (startDate) {
      withdrawalsQuery += ' AND created_at >= ?'
      withdrawalsParams.push(startDate)
    }
    if (endDate) {
      withdrawalsQuery += ' AND created_at <= ?'
      withdrawalsParams.push(endDate)
    }
    
    const withdrawalsResult = execQuery(withdrawalsQuery, withdrawalsParams)

    return {
      totalSales: result.totalSales || 0,
      totalInvoices: result.totalInvoices || 0,
      inStockItems: inStock?.inStockItems || 0,
      totalWithdrawals: withdrawalsResult?.totalWithdrawals || 0,
      invoices
    }
  })

  // Withdrawals
  ipcMain.handle('db:getWithdrawals', (event, branchId) => {
    let query = 'SELECT * FROM withdrawals WHERE 1=1'
    const params = []
    if (branchId) {
      query += ' AND branch_id = ?'
      params.push(branchId)
    }
    query += ' ORDER BY created_at DESC'
    return execQueryAll(query, params)
  })
  ipcMain.handle('db:addWithdrawal', (event, withdrawal) => {
    runQuery(`
      INSERT INTO withdrawals (branch_id, category, amount, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [
      withdrawal.branch_id || null,
      withdrawal.category,
      withdrawal.amount,
      withdrawal.notes || null,
    ])
    const id = getLastInsertId()
    saveDatabase()
    return execQuery('SELECT * FROM withdrawals WHERE id = ?', [id])
  })
  ipcMain.handle('db:deleteWithdrawal', (event, id) => {
    runQuery('DELETE FROM withdrawals WHERE id = ?', [id])
    return true
  })

  // Withdrawal Categories
  ipcMain.handle('db:getWithdrawalCategories', () => {
    return execQueryAll('SELECT * FROM withdrawal_categories ORDER BY name ASC')
  })
  ipcMain.handle('db:addWithdrawalCategory', (event, name) => {
    runQuery('INSERT INTO withdrawal_categories (name, created_at, updated_at) VALUES (?, datetime(\'now\'), datetime(\'now\'))', [name])
    const id = getLastInsertId()
    return execQuery('SELECT * FROM withdrawal_categories WHERE id = ?', [id])
  })
  ipcMain.handle('db:updateWithdrawalCategory', (event, id, name) => {
    runQuery('UPDATE withdrawal_categories SET name = ?, updated_at = datetime(\'now\') WHERE id = ?', [name, id])
    return execQuery('SELECT * FROM withdrawal_categories WHERE id = ?', [id])
  })
  ipcMain.handle('db:deleteWithdrawalCategory', (event, id) => {
    runQuery('DELETE FROM withdrawal_categories WHERE id = ?', [id])
    return true
  })

  // Employees
  ipcMain.handle('db:getEmployees', (event, branchId) => {
    let query = 'SELECT * FROM employees WHERE 1=1'
    const params = []
    if (branchId) {
      query += ' AND branch_id = ?'
      params.push(branchId)
    }
    query += ' ORDER BY created_at DESC'
    return execQueryAll(query, params)
  })
  ipcMain.handle('db:addEmployee', (event, employee) => {
    runQuery(`
      INSERT INTO employees (branch_id, name, phone, role, salary, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [
      employee.branch_id || null,
      employee.name,
      employee.phone || null,
      employee.role || null,
      employee.salary || 0,
      employee.status || 'active',
      employee.notes || null
    ])
    const id = getLastInsertId()
    return execQuery('SELECT * FROM employees WHERE id = ?', [id])
  })
  ipcMain.handle('db:updateEmployee', (event, id, updates) => {
    const fields = []
    const values = []
    Object.keys(updates).forEach(key => {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = ?`)
        values.push(updates[key])
      }
    })
    fields.push("updated_at = datetime('now')")
    values.push(id)
    runQuery(`UPDATE employees SET ${fields.join(', ')} WHERE id = ?`, values)
    return execQuery('SELECT * FROM employees WHERE id = ?', [id])
  })
  ipcMain.handle('db:deleteEmployee', (event, id) => {
    runQuery('DELETE FROM employees WHERE id = ?', [id])
    return true
  })

  // Salaries (employee payments)
  ipcMain.handle('db:getSalariesForEmployee', (event, employeeId) => {
    return execQueryAll('SELECT * FROM salaries WHERE employee_id = ? ORDER BY pay_date DESC', [employeeId])
  })
  ipcMain.handle('db:addSalary', (event, salary) => {
    runQuery(`
      INSERT INTO salaries (employee_id, amount, pay_date, period_start, period_end, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      salary.employee_id,
      salary.amount,
      salary.pay_date || new Date().toISOString(),
      salary.period_start || null,
      salary.period_end || null,
      salary.notes || null
    ])
    const id = getLastInsertId()
    saveDatabase()
    return execQuery('SELECT * FROM salaries WHERE id = ?', [id])
  })

  // Users
  ipcMain.handle('db:getCurrentUser', (event, userId) => {
    return execQuery('SELECT id, username, name, role, avatar FROM users WHERE id = ?', [userId])
  })
  ipcMain.handle('db:updateUserAvatar', (event, userId, avatar) => {
    const avatarValue = avatar || null
    runQuery("UPDATE users SET avatar = ?, updated_at = datetime('now') WHERE id = ?", [avatarValue, userId])
    saveDatabase()
    return execQuery('SELECT id, username, name, role, avatar FROM users WHERE id = ?', [userId])
  })

  // Purchase Items
  ipcMain.handle('db:getPurchaseItems', () => {
    return execQueryAll('SELECT * FROM purchase_items ORDER BY name ASC')
  })
  ipcMain.handle('db:addPurchaseItem', (event, item) => {
    runQuery(`
      INSERT INTO purchase_items (name, unit, description, created_at, updated_at)
      VALUES (?, ?, ?, datetime('now'), datetime('now'))
    `, [
      item.name,
      item.unit || 'قطعة',
      item.description || null
    ])
    const id = getLastInsertId()
    saveDatabase()
    return execQuery('SELECT * FROM purchase_items WHERE id = ?', [id])
  })
  ipcMain.handle('db:updatePurchaseItem', (event, id, updates) => {
    const fields = []
    const values = []
    Object.keys(updates).forEach(key => {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = ?`)
        values.push(updates[key])
      }
    })
    fields.push("updated_at = datetime('now')")
    values.push(id)
    runQuery(`UPDATE purchase_items SET ${fields.join(', ')} WHERE id = ?`, values)
    saveDatabase()
    return execQuery('SELECT * FROM purchase_items WHERE id = ?', [id])
  })
  ipcMain.handle('db:deletePurchaseItem', (event, id) => {
    runQuery('DELETE FROM purchase_items WHERE id = ?', [id])
    saveDatabase()
    return true
  })

  // Branches
  ipcMain.handle('db:getBranches', () => {
    return execQueryAll('SELECT * FROM branches WHERE is_active = 1 ORDER BY name')
  })
  ipcMain.handle('db:getAllBranches', () => {
    return execQueryAll('SELECT * FROM branches ORDER BY name')
  })
  ipcMain.handle('db:addBranch', (event, branch) => {
    runQuery(`
      INSERT INTO branches (name, address, phone, notes, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [
      branch.name,
      branch.address || null,
      branch.phone || null,
      branch.notes || null,
      branch.is_active !== undefined ? (branch.is_active ? 1 : 0) : 1
    ])
    const id = getLastInsertId()
    saveDatabase()
    return execQuery('SELECT * FROM branches WHERE id = ?', [id])
  })
  ipcMain.handle('db:updateBranch', (event, id, updates) => {
    const fields = []
    const values = []
    Object.keys(updates).forEach(key => {
      if (key !== 'id' && key !== 'created_at') {
        if (key === 'is_active') {
          fields.push(`${key} = ?`)
          values.push(updates[key] ? 1 : 0)
        } else {
          fields.push(`${key} = ?`)
          values.push(updates[key])
        }
      }
    })
    fields.push("updated_at = datetime('now')")
    values.push(id)
    runQuery(`UPDATE branches SET ${fields.join(', ')} WHERE id = ?`, values)
    saveDatabase()
    return execQuery('SELECT * FROM branches WHERE id = ?', [id])
  })
  ipcMain.handle('db:deleteBranch', (event, id) => {
    // Check if branch has any data
    const hasProducts = execQuery('SELECT COUNT(*) as count FROM products WHERE branch_id = ?', [id])
    const hasInvoices = execQuery('SELECT COUNT(*) as count FROM invoices WHERE branch_id = ?', [id])
    
    if ((hasProducts?.count || 0) > 0 || (hasInvoices?.count || 0) > 0) {
      // Soft delete - just mark as inactive
      runQuery("UPDATE branches SET is_active = 0, updated_at = datetime('now') WHERE id = ?", [id])
    } else {
      // Hard delete if no data
      runQuery('DELETE FROM branches WHERE id = ?', [id])
    }
    saveDatabase()
    return true
  })

  // Settings
  ipcMain.handle('db:getSettings', () => {
    const settings = execQueryAll('SELECT key, value FROM settings')
    const result = {}
    settings.forEach(setting => {
      result[setting.key] = setting.value
    })
    return result
  })
  ipcMain.handle('db:updateSetting', (event, key, value) => {
    const existing = execQuery('SELECT id FROM settings WHERE key = ?', [key])
    if (existing && Object.keys(existing).length > 0) {
      runQuery("UPDATE settings SET value = ?, updated_at = datetime('now') WHERE key = ?", [value, key])
    } else {
      runQuery("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))", [key, value])
    }
    saveDatabase()
    return execQuery('SELECT * FROM settings WHERE key = ?', [key])
  })
}

app.on('window-all-closed', () => {
  // Save database before closing
  if (db) {
    saveDatabase()
  }
  
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  // Save database before quitting
  if (db) {
    saveDatabase()
  }
})

