// Database service using SQLite via Electron IPC
// Falls back to localStorage in browser mode

class DatabaseService {
  constructor() {
    this.storagePrefix = 'cashier_'
    this.isElectron = typeof window !== 'undefined' && window.electronAPI
  }

  // Helper method to call Electron API or use localStorage fallback
  async callAPI(method, ...args) {
    if (this.isElectron) {
      return await window.electronAPI[method](...args)
    } else {
      // Fallback to localStorage for browser mode
      return this.localStorageFallback(method, ...args)
    }
  }

  // localStorage fallback for browser mode
  localStorageFallback(method, ...args) {
    // Keep existing localStorage implementation for browser compatibility
    const methodMap = {
      'getProducts': () => this.getProducts(),
      'addProduct': (product) => this.addProduct(product),
      'updateProduct': (id, updates) => this.updateProduct(id, updates),
      'deleteProduct': (id) => this.deleteProduct(id),
      'getSuppliers': () => this.getSuppliers(),
      'addSupplier': (supplier) => this.addSupplier(supplier),
      'updateSupplier': (id, updates) => this.updateSupplier(id, updates),
      'deleteSupplier': (id) => this.deleteSupplier(id),
      'getSupplierTotalPurchases': (supplierId) => this.getSupplierTotalPurchases(supplierId),
      'getInvoices': () => this.getInvoices(),
      'addInvoice': (invoice) => this.addInvoice(invoice),
      'updateInvoice': (id, invoiceData) => this.updateInvoice(id, invoiceData),
      'deleteInvoice': (id) => this.deleteInvoice(id),
      'getPurchaseInvoices': () => this.getPurchaseInvoices(),
      'addPurchaseInvoice': (invoice) => this.addPurchaseInvoice(invoice),
      'deletePurchaseInvoice': (id) => this.deletePurchaseInvoice(id),
      'getSupplierPurchaseInvoices': (supplierId) => this.getSupplierPurchaseInvoices(supplierId),
      'getPurchaseDebts': () => this.getPurchaseDebts(),
      'updatePurchaseInvoicePayment': (invoiceId, additionalPaid) => this.updatePurchaseInvoicePayment(invoiceId, additionalPaid),
      'getDebts': () => this.getDebts(),
      'addDebt': (debt) => this.addDebt(debt),
      'addPayment': (debtId, payment) => this.addPayment(debtId, payment),
      'getSalesReport': (startDate, endDate) => this.getSalesReport(startDate, endDate),
      'getWithdrawals': () => this.getWithdrawals(),
      'addWithdrawal': (withdrawal) => this.addWithdrawal(withdrawal),
      'deleteWithdrawal': (id) => this.deleteWithdrawal(id),
      'getWithdrawalCategories': () => this.getWithdrawalCategories(),
      'addWithdrawalCategory': (name) => this.addWithdrawalCategory(name),
      'updateWithdrawalCategory': (id, name) => this.updateWithdrawalCategory(id, name),
      'deleteWithdrawalCategory': (id) => this.deleteWithdrawalCategory(id),
      'getEmployees': () => this.getEmployees(),
      'addEmployee': (employee) => this.addEmployee(employee),
      'updateEmployee': (id, updates) => this.updateEmployee(id, updates),
      'deleteEmployee': (id) => this.deleteEmployee(id),
      'getSalariesForEmployee': (employeeId) => this.getSalariesForEmployee(employeeId),
      'addSalary': (salary) => this.addSalary(salary),
      'getSettings': () => this.getSettings(),
      'updateSetting': (key, value) => this.updateSetting(key, value),
      'getCurrentUser': (userId) => this.getCurrentUser(userId),
      'updateUserAvatar': (userId, avatar) => this.updateUserAvatar(userId, avatar),
      'getBranches': () => this.getBranches(),
      'getAllBranches': () => this.getAllBranches(),
      'addBranch': (branch) => this.addBranch(branch),
      'updateBranch': (id, updates) => this.updateBranch(id, updates),
      'deleteBranch': (id) => this.deleteBranch(id),
      'getPurchaseItems': () => this.getPurchaseItems(),
      'addPurchaseItem': (item) => this.addPurchaseItem(item),
      'updatePurchaseItem': (id, updates) => this.updatePurchaseItem(id, updates),
      'deletePurchaseItem': (id) => this.deletePurchaseItem(id),
    }

    const handler = methodMap[method]
    if (handler) {
      return handler(...args)
    }
    throw new Error(`Method ${method} not found`)
  }

  // Users
  async login(username, password) {
    // This will be handled by AuthContext for now
    return { success: true }
  }

  // Products
  getProducts(branchId) {
    if (this.isElectron) {
      return this.callAPI('getProducts', branchId)
    }
    const products = JSON.parse(localStorage.getItem(this.storagePrefix + 'products') || '[]')
    if (branchId) {
      return Promise.resolve(products.filter(p => !p.branch_id || p.branch_id === branchId))
    }
    return Promise.resolve(products)
  }

  async addProduct(product) {
    if (this.isElectron) {
      return await this.callAPI('addProduct', product)
    }
    const products = await this.getProducts()
    const newProduct = {
      ...product,
      id: Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    products.push(newProduct)
    this.saveProducts(products)
    return newProduct
  }

  async updateProduct(id, updates) {
    if (this.isElectron) {
      return await this.callAPI('updateProduct', id, updates)
    }
    const products = await this.getProducts()
    const index = products.findIndex(p => p.id === id)
    if (index !== -1) {
      products[index] = {
        ...products[index],
        ...updates,
        updated_at: new Date().toISOString()
      }
      this.saveProducts(products)
      return products[index]
    }
    return null
  }

  async deleteProduct(id) {
    if (this.isElectron) {
      return await this.callAPI('deleteProduct', id)
    }
    const products = await this.getProducts()
    const filtered = products.filter(p => p.id !== id)
    this.saveProducts(filtered)
    return true
  }

  saveProducts(products) {
    localStorage.setItem(this.storagePrefix + 'products', JSON.stringify(products))
  }

  // Invoices
  getInvoices(branchId) {
    if (this.isElectron) {
      return this.callAPI('getInvoices', branchId)
    }
    const invoices = JSON.parse(localStorage.getItem(this.storagePrefix + 'invoices') || '[]')
    if (branchId) {
      return Promise.resolve(invoices.filter(i => !i.branch_id || i.branch_id === branchId))
    }
    return Promise.resolve(invoices)
  }

  saveInvoices(invoices) {
    localStorage.setItem(this.storagePrefix + 'invoices', JSON.stringify(invoices))
  }

  async addInvoice(invoice) {
    if (this.isElectron) {
      return await this.callAPI('addInvoice', invoice)
    }
    const invoices = await this.getInvoices()
    const invoiceNumber = `INV-${Date.now()}`
    const newInvoice = {
      ...invoice,
      id: Date.now(),
      invoice_number: invoiceNumber,
      created_at: new Date().toISOString(),
      items: invoice.items || [],
      paid_amount: invoice.paid_amount || 0,
      remaining_amount: invoice.remaining_amount || 0,
    }
    invoices.push(newInvoice)
    this.saveInvoices(invoices)
    
    // Update product quantities
    if (invoice.items) {
      invoice.items.forEach(item => {
        const products = this.getProducts()
        products.then(productsList => {
          const product = productsList.find(p => p.id === item.product_id)
          if (product) {
            product.quantity = (product.quantity || 0) - item.quantity
            this.updateProduct(product.id, { quantity: product.quantity })
          }
        })
      })
    }
    
    return newInvoice
  }

  async updateInvoice(id, invoiceData) {
    if (this.isElectron) {
      return await this.callAPI('updateInvoice', id, invoiceData)
    }
    const invoices = await this.getInvoices()
    const index = invoices.findIndex(inv => inv.id === id)
    if (index !== -1) {
      invoices[index] = { ...invoices[index], ...invoiceData, updated_at: new Date().toISOString() }
      this.saveInvoices(invoices)
      return invoices[index]
    }
    return null
  }

  async deleteInvoice(id) {
    if (this.isElectron) {
      return await this.callAPI('deleteInvoice', id)
    }
    const invoices = await this.getInvoices()
    const filtered = invoices.filter(inv => inv.id !== id)
    this.saveInvoices(filtered)
    return true
  }

  // Debts
  getDebts(branchId) {
    if (this.isElectron) {
      return this.callAPI('getDebts', branchId)
    }
    const debts = JSON.parse(localStorage.getItem(this.storagePrefix + 'debts') || '[]')
    if (branchId) {
      return Promise.resolve(debts.filter(d => !d.branch_id || d.branch_id === branchId))
    }
    return Promise.resolve(debts)
  }

  saveDebts(debts) {
    localStorage.setItem(this.storagePrefix + 'debts', JSON.stringify(debts))
  }

  async addDebt(debt) {
    if (this.isElectron) {
      return await this.callAPI('addDebt', debt)
    }
    const debts = await this.getDebts()
    const newDebt = {
      ...debt,
      id: Date.now(),
      paid_amount: 0,
      remaining_amount: debt.total_amount,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    debts.push(newDebt)
    this.saveDebts(debts)
    return newDebt
  }

  async addPayment(debtId, payment) {
    if (this.isElectron) {
      return await this.callAPI('addPayment', debtId, payment)
    }
    const debts = await this.getDebts()
    const debt = debts.find(d => d.id === debtId)
    if (debt) {
      debt.paid_amount = (debt.paid_amount || 0) + payment.amount
      debt.remaining_amount = debt.total_amount - debt.paid_amount
      debt.status = debt.remaining_amount <= 0 ? 'paid' : 'pending'
      debt.updated_at = new Date().toISOString()
      this.saveDebts(debts)
      return debt
    }
    return null
  }

  // Suppliers
  getSuppliers(branchId) {
    if (this.isElectron) {
      return this.callAPI('getSuppliers', branchId)
    }
    const suppliers = JSON.parse(localStorage.getItem(this.storagePrefix + 'suppliers') || '[]')
    if (branchId) {
      return Promise.resolve(suppliers.filter(s => !s.branch_id || s.branch_id === branchId))
    }
    return Promise.resolve(suppliers)
  }

  saveSuppliers(suppliers) {
    localStorage.setItem(this.storagePrefix + 'suppliers', JSON.stringify(suppliers))
  }

  async addSupplier(supplier) {
    if (this.isElectron) {
      return await this.callAPI('addSupplier', supplier)
    }
    const suppliers = await this.getSuppliers()
    const newSupplier = {
      ...supplier,
      id: Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    suppliers.push(newSupplier)
    this.saveSuppliers(suppliers)
    return newSupplier
  }

  async updateSupplier(id, updates) {
    if (this.isElectron) {
      return await this.callAPI('updateSupplier', id, updates)
    }
    const suppliers = await this.getSuppliers()
    const index = suppliers.findIndex(s => s.id === id)
    if (index !== -1) {
      suppliers[index] = {
        ...suppliers[index],
        ...updates,
        updated_at: new Date().toISOString()
      }
      this.saveSuppliers(suppliers)
      return suppliers[index]
    }
    return null
  }

  async deleteSupplier(id) {
    if (this.isElectron) {
      return await this.callAPI('deleteSupplier', id)
    }
    const suppliers = await this.getSuppliers()
    const filtered = suppliers.filter(s => s.id !== id)
    this.saveSuppliers(filtered)
    return true
  }

  async getSupplierTotalPurchases(supplierId) {
    if (this.isElectron) {
      return await this.callAPI('getSupplierTotalPurchases', supplierId)
    }
    const purchaseInvoices = await this.getPurchaseInvoices()
    const supplierInvoices = purchaseInvoices.filter(inv => inv.supplier_id === supplierId)
    return supplierInvoices.reduce((sum, inv) => sum + (inv.final_amount || 0), 0)
  }

  // Purchase Invoices
  getPurchaseInvoices(branchId) {
    if (this.isElectron) {
      return this.callAPI('getPurchaseInvoices', branchId)
    }
    const invoices = JSON.parse(localStorage.getItem(this.storagePrefix + 'purchase_invoices') || '[]')
    if (branchId) {
      return Promise.resolve(invoices.filter(i => !i.branch_id || i.branch_id === branchId))
    }
    return Promise.resolve(invoices)
  }

  // Withdrawals
  getWithdrawals(branchId) {
    if (this.isElectron) {
      return this.callAPI('getWithdrawals', branchId)
    }
    const withdrawals = JSON.parse(localStorage.getItem(this.storagePrefix + 'withdrawals') || '[]')
    if (branchId) {
      return Promise.resolve(withdrawals.filter(w => !w.branch_id || w.branch_id === branchId))
    }
    return Promise.resolve(withdrawals)
  }
  saveWithdrawals(rows) {
    localStorage.setItem(this.storagePrefix + 'withdrawals', JSON.stringify(rows))
  }
  async addWithdrawal(withdrawal) {
    if (this.isElectron) {
      return await this.callAPI('addWithdrawal', withdrawal)
    }
    const rows = await this.getWithdrawals()
    const newRow = { id: Date.now(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...withdrawal }
    rows.push(newRow)
    this.saveWithdrawals(rows)
    return newRow
  }
  async deleteWithdrawal(id) {
    if (this.isElectron) {
      return await this.callAPI('deleteWithdrawal', id)
    }
    const rows = await this.getWithdrawals()
    this.saveWithdrawals(rows.filter(r => r.id !== id))
    return true
  }

  // Withdrawal categories
  getWithdrawalCategories() {
    if (this.isElectron) {
      return this.callAPI('getWithdrawalCategories')
    }
    const cats = localStorage.getItem(this.storagePrefix + 'withdrawal_categories')
    return Promise.resolve(cats ? JSON.parse(cats) : [])
  }
  saveWithdrawalCategories(rows) {
    localStorage.setItem(this.storagePrefix + 'withdrawal_categories', JSON.stringify(rows))
  }
  async addWithdrawalCategory(name) {
    if (this.isElectron) {
      return await this.callAPI('addWithdrawalCategory', name)
    }
    const rows = await this.getWithdrawalCategories()
    const newRow = { id: Date.now(), name, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
    rows.push(newRow)
    this.saveWithdrawalCategories(rows)
    return newRow
  }
  async updateWithdrawalCategory(id, name) {
    if (this.isElectron) {
      return await this.callAPI('updateWithdrawalCategory', id, name)
    }
    const rows = await this.getWithdrawalCategories()
    const idx = rows.findIndex(r => r.id === id)
    if (idx !== -1) {
      rows[idx] = { ...rows[idx], name, updated_at: new Date().toISOString() }
      this.saveWithdrawalCategories(rows)
      return rows[idx]
    }
    return null
  }
  async deleteWithdrawalCategory(id) {
    if (this.isElectron) {
      return await this.callAPI('deleteWithdrawalCategory', id)
    }
    const rows = await this.getWithdrawalCategories()
    this.saveWithdrawalCategories(rows.filter(r => r.id !== id))
    return true
  }

  // Employees
  getEmployees(branchId) {
    if (this.isElectron) {
      return this.callAPI('getEmployees', branchId)
    }
    const employees = JSON.parse(localStorage.getItem(this.storagePrefix + 'employees') || '[]')
    if (branchId) {
      return Promise.resolve(employees.filter(e => !e.branch_id || e.branch_id === branchId))
    }
    return Promise.resolve(employees)
  }
  saveEmployees(rows) {
    localStorage.setItem(this.storagePrefix + 'employees', JSON.stringify(rows))
  }
  async addEmployee(employee) {
    if (this.isElectron) {
      return await this.callAPI('addEmployee', employee)
    }
    const rows = await this.getEmployees()
    const newRow = { id: Date.now(), status: 'active', created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...employee }
    rows.push(newRow)
    this.saveEmployees(rows)
    return newRow
  }
  async updateEmployee(id, updates) {
    if (this.isElectron) {
      return await this.callAPI('updateEmployee', id, updates)
    }
    const rows = await this.getEmployees()
    const idx = rows.findIndex(r => r.id === id)
    if (idx !== -1) {
      rows[idx] = { ...rows[idx], ...updates, updated_at: new Date().toISOString() }
      this.saveEmployees(rows)
      return rows[idx]
    }
    return null
  }
  async deleteEmployee(id) {
    if (this.isElectron) {
      return await this.callAPI('deleteEmployee', id)
    }
    const rows = await this.getEmployees()
    this.saveEmployees(rows.filter(r => r.id !== id))
    return true
  }

  // Salaries
  async getSalariesForEmployee(employeeId) {
    if (this.isElectron) {
      return await this.callAPI('getSalariesForEmployee', employeeId)
    }
    const salaries = JSON.parse(localStorage.getItem(this.storagePrefix + 'salaries') || '[]')
    return salaries.filter(s => s.employee_id === employeeId)
  }
  async addSalary(salary) {
    if (this.isElectron) {
      return await this.callAPI('addSalary', salary)
    }
    const salaries = JSON.parse(localStorage.getItem(this.storagePrefix + 'salaries') || '[]')
    const newRow = { id: Date.now(), pay_date: new Date().toISOString(), ...salary }
    salaries.push(newRow)
    localStorage.setItem(this.storagePrefix + 'salaries', JSON.stringify(salaries))
    return newRow
  }
  savePurchaseInvoices(invoices) {
    localStorage.setItem(this.storagePrefix + 'purchase_invoices', JSON.stringify(invoices))
  }

  async addPurchaseInvoice(invoice) {
    if (this.isElectron) {
      return await this.callAPI('addPurchaseInvoice', invoice)
    }
    const invoices = await this.getPurchaseInvoices()
    const invoiceNumber = `PUR-${Date.now()}`
    const newInvoice = {
      ...invoice,
      id: Date.now(),
      invoice_number: invoiceNumber,
      created_at: new Date().toISOString(),
      items: invoice.items || [],
      paid_amount: invoice.paid_amount || 0,
      remaining_amount: Math.max(0, (invoice.final_amount || 0) - (invoice.paid_amount || 0)),
      status: ((invoice.final_amount || 0) - (invoice.paid_amount || 0)) > 0 ? 'credit' : 'paid'
    }
    invoices.push(newInvoice)
    this.savePurchaseInvoices(invoices)
    
    // Update product quantities
    if (invoice.items) {
      for (const item of invoice.items) {
        if (item.product_id) {
          const products = await this.getProducts()
          const product = products.find(p => p.id === item.product_id)
          if (product) {
            const newQuantity = (product.quantity || 0) + (item.quantity || 0)
            await this.updateProduct(product.id, { quantity: newQuantity })
          }
        }
      }
    }
    
    return newInvoice
  }
  async getSupplierPurchaseInvoices(supplierId) {
    if (this.isElectron) {
      return await this.callAPI('getSupplierPurchaseInvoices', supplierId)
    }
    const invoices = await this.getPurchaseInvoices()
    return invoices.filter(inv => inv.supplier_id === supplierId)
  }

  async getPurchaseDebts(branchId) {
    if (this.isElectron) {
      return await this.callAPI('getPurchaseDebts', branchId)
    }
    const invoices = await this.getPurchaseInvoices(branchId)
    return invoices.filter(inv => (inv.remaining_amount || 0) > 0)
  }

  async updatePurchaseInvoicePayment(invoiceId, additionalPaid) {
    if (this.isElectron) {
      return await this.callAPI('updatePurchaseInvoicePayment', invoiceId, additionalPaid)
    }
    const invoices = await this.getPurchaseInvoices()
    const invoice = invoices.find(inv => inv.id === invoiceId)
    if (invoice) {
      const currentPaid = parseFloat(invoice.paid_amount || 0)
      const finalAmount = parseFloat(invoice.final_amount || 0)
      const newPaid = Math.min(currentPaid + parseFloat(additionalPaid || 0), finalAmount)
      const newRemaining = Math.max(0, finalAmount - newPaid)
      invoice.paid_amount = newPaid
      invoice.remaining_amount = newRemaining
      invoice.status = newRemaining > 0 ? 'credit' : 'paid'
      this.savePurchaseInvoices(invoices)
      return invoice
    }
    return null
  }

  async deletePurchaseInvoice(id) {
    if (this.isElectron) {
      return await this.callAPI('deletePurchaseInvoice', id)
    }
    const invoices = await this.getPurchaseInvoices()
    const filtered = invoices.filter(inv => inv.id !== id)
    this.savePurchaseInvoices(filtered)
    return true
  }

  // Reports
  async getSalesReport(startDate, endDate, branchId) {
    if (this.isElectron) {
      return await this.callAPI('getSalesReport', startDate, endDate, branchId)
    }
    const invoices = await this.getInvoices(branchId)
    const filtered = invoices.filter(inv => {
      const invDate = new Date(inv.created_at)
      return (!startDate || invDate >= new Date(startDate)) &&
             (!endDate || invDate <= new Date(endDate))
    })
    
    return {
      totalSales: filtered.reduce((sum, inv) => sum + (inv.final_amount || 0), 0),
      totalInvoices: filtered.length,
      totalItems: filtered.reduce((sum, inv) => sum + (inv.items?.length || 0), 0),
      invoices: filtered
    }
  }

  // Settings
  async getSettings() {
    if (this.isElectron) {
      return await this.callAPI('getSettings')
    }
    const settings = localStorage.getItem(this.storagePrefix + 'settings')
    return Promise.resolve(settings ? JSON.parse(settings) : {})
  }

  async updateSetting(key, value) {
    if (this.isElectron) {
      return await this.callAPI('updateSetting', key, value)
    }
    const settings = await this.getSettings()
    settings[key] = value
    localStorage.setItem(this.storagePrefix + 'settings', JSON.stringify(settings))
    return Promise.resolve(settings)
  }

  // Users
  async getCurrentUser(userId) {
    if (this.isElectron) {
      return await this.callAPI('getCurrentUser', userId)
    }
    const users = localStorage.getItem(this.storagePrefix + 'users') || '[]'
    const usersList = JSON.parse(users)
    return Promise.resolve(usersList.find(u => u.id === userId) || null)
  }

  async updateUserAvatar(userId, avatar) {
    if (this.isElectron) {
      return await this.callAPI('updateUserAvatar', userId, avatar || '')
    }
    const users = localStorage.getItem(this.storagePrefix + 'users') || '[]'
    const usersList = JSON.parse(users)
    const user = usersList.find(u => u.id === userId)
    if (user) {
      user.avatar = avatar || ''
      localStorage.setItem(this.storagePrefix + 'users', JSON.stringify(usersList))
    }
    return Promise.resolve(user)
  }

  // Branches
  async getBranches() {
    if (this.isElectron) {
      return await this.callAPI('getBranches')
    }
    const branches = localStorage.getItem(this.storagePrefix + 'branches') || '[]'
    return Promise.resolve(JSON.parse(branches).filter(b => b.is_active))
  }

  async getAllBranches() {
    if (this.isElectron) {
      return await this.callAPI('getAllBranches')
    }
    const branches = localStorage.getItem(this.storagePrefix + 'branches') || '[]'
    return Promise.resolve(JSON.parse(branches))
  }

  async addBranch(branch) {
    if (this.isElectron) {
      return await this.callAPI('addBranch', branch)
    }
    const branches = JSON.parse(localStorage.getItem(this.storagePrefix + 'branches') || '[]')
    const newBranch = {
      ...branch,
      id: Date.now(),
      is_active: branch.is_active !== undefined ? branch.is_active : true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    branches.push(newBranch)
    localStorage.setItem(this.storagePrefix + 'branches', JSON.stringify(branches))
    return Promise.resolve(newBranch)
  }

  async updateBranch(id, updates) {
    if (this.isElectron) {
      return await this.callAPI('updateBranch', id, updates)
    }
    const branches = JSON.parse(localStorage.getItem(this.storagePrefix + 'branches') || '[]')
    const index = branches.findIndex(b => b.id === id)
    if (index !== -1) {
      branches[index] = { ...branches[index], ...updates, updated_at: new Date().toISOString() }
      localStorage.setItem(this.storagePrefix + 'branches', JSON.stringify(branches))
      return Promise.resolve(branches[index])
    }
    return Promise.resolve(null)
  }

  async deleteBranch(id) {
    if (this.isElectron) {
      return await this.callAPI('deleteBranch', id)
    }
    const branches = JSON.parse(localStorage.getItem(this.storagePrefix + 'branches') || '[]')
    const filtered = branches.filter(b => b.id !== id)
    localStorage.setItem(this.storagePrefix + 'branches', JSON.stringify(filtered))
    return Promise.resolve(true)
  }

  // Purchase Items
  async getPurchaseItems() {
    if (this.isElectron) {
      return await this.callAPI('getPurchaseItems')
    }
    const items = localStorage.getItem(this.storagePrefix + 'purchase_items') || '[]'
    return Promise.resolve(JSON.parse(items))
  }

  async addPurchaseItem(item) {
    if (this.isElectron) {
      return await this.callAPI('addPurchaseItem', item)
    }
    const items = JSON.parse(localStorage.getItem(this.storagePrefix + 'purchase_items') || '[]')
    const newItem = {
      ...item,
      id: Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    items.push(newItem)
    localStorage.setItem(this.storagePrefix + 'purchase_items', JSON.stringify(items))
    return Promise.resolve(newItem)
  }

  async updatePurchaseItem(id, updates) {
    if (this.isElectron) {
      return await this.callAPI('updatePurchaseItem', id, updates)
    }
    const items = JSON.parse(localStorage.getItem(this.storagePrefix + 'purchase_items') || '[]')
    const index = items.findIndex(i => i.id === id)
    if (index !== -1) {
      items[index] = { ...items[index], ...updates, updated_at: new Date().toISOString() }
      localStorage.setItem(this.storagePrefix + 'purchase_items', JSON.stringify(items))
      return Promise.resolve(items[index])
    }
    return Promise.resolve(null)
  }

  async deletePurchaseItem(id) {
    if (this.isElectron) {
      return await this.callAPI('deletePurchaseItem', id)
    }
    const items = JSON.parse(localStorage.getItem(this.storagePrefix + 'purchase_items') || '[]')
    const filtered = items.filter(i => i.id !== id)
    localStorage.setItem(this.storagePrefix + 'purchase_items', JSON.stringify(filtered))
    return Promise.resolve(true)
  }
}

export default new DatabaseService()
