import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  
  // Products
  getProducts: (branchId) => ipcRenderer.invoke('db:getProducts', branchId),
  addProduct: (product) => ipcRenderer.invoke('db:addProduct', product),
  updateProduct: (id, updates) => ipcRenderer.invoke('db:updateProduct', id, updates),
  deleteProduct: (id) => ipcRenderer.invoke('db:deleteProduct', id),
  
  // Suppliers
  getSuppliers: (branchId) => ipcRenderer.invoke('db:getSuppliers', branchId),
  addSupplier: (supplier) => ipcRenderer.invoke('db:addSupplier', supplier),
  updateSupplier: (id, updates) => ipcRenderer.invoke('db:updateSupplier', id, updates),
  deleteSupplier: (id) => ipcRenderer.invoke('db:deleteSupplier', id),
  getSupplierTotalPurchases: (supplierId) => ipcRenderer.invoke('db:getSupplierTotalPurchases', supplierId),
  
  // Invoices (Sales)
  getInvoices: (branchId) => ipcRenderer.invoke('db:getInvoices', branchId),
  getInvoiceById: (id) => ipcRenderer.invoke('db:getInvoiceById', id),
  addInvoice: (invoice) => ipcRenderer.invoke('db:addInvoice', invoice),
  updateInvoice: (id, invoiceData) => ipcRenderer.invoke('db:updateInvoice', id, invoiceData),
  deleteInvoice: (id) => ipcRenderer.invoke('db:deleteInvoice', id),
  
  // Purchase Invoices
  getPurchaseInvoices: (branchId) => ipcRenderer.invoke('db:getPurchaseInvoices', branchId),
  getPurchaseInvoiceById: (id) => ipcRenderer.invoke('db:getPurchaseInvoiceById', id),
  addPurchaseInvoice: (invoice) => ipcRenderer.invoke('db:addPurchaseInvoice', invoice),
  deletePurchaseInvoice: (id) => ipcRenderer.invoke('db:deletePurchaseInvoice', id),
  getSupplierPurchaseInvoices: (supplierId) => ipcRenderer.invoke('db:getSupplierPurchaseInvoices', supplierId),
  getPurchaseDebts: (branchId) => ipcRenderer.invoke('db:getPurchaseDebts', branchId),
  updatePurchaseInvoicePayment: (invoiceId, additionalPaid) => ipcRenderer.invoke('db:updatePurchaseInvoicePayment', invoiceId, additionalPaid),
  
  // Debts
  getDebts: (branchId) => ipcRenderer.invoke('db:getDebts', branchId),
  addDebt: (debt) => ipcRenderer.invoke('db:addDebt', debt),
  addPayment: (debtId, payment) => ipcRenderer.invoke('db:addPayment', debtId, payment),
  
  // Reports
  getSalesReport: (startDate, endDate, branchId) => ipcRenderer.invoke('db:getSalesReport', startDate, endDate, branchId),

  // Withdrawals
  getWithdrawals: (branchId) => ipcRenderer.invoke('db:getWithdrawals', branchId),
  addWithdrawal: (withdrawal) => ipcRenderer.invoke('db:addWithdrawal', withdrawal),
  deleteWithdrawal: (id) => ipcRenderer.invoke('db:deleteWithdrawal', id),

  // Withdrawal Categories
  getWithdrawalCategories: () => ipcRenderer.invoke('db:getWithdrawalCategories'),
  addWithdrawalCategory: (name) => ipcRenderer.invoke('db:addWithdrawalCategory', name),
  updateWithdrawalCategory: (id, name) => ipcRenderer.invoke('db:updateWithdrawalCategory', id, name),
  deleteWithdrawalCategory: (id) => ipcRenderer.invoke('db:deleteWithdrawalCategory', id),

  // Employees & Salaries
  getEmployees: (branchId) => ipcRenderer.invoke('db:getEmployees', branchId),
  addEmployee: (employee) => ipcRenderer.invoke('db:addEmployee', employee),
  updateEmployee: (id, updates) => ipcRenderer.invoke('db:updateEmployee', id, updates),
  deleteEmployee: (id) => ipcRenderer.invoke('db:deleteEmployee', id),
  getSalariesForEmployee: (employeeId) => ipcRenderer.invoke('db:getSalariesForEmployee', employeeId),
  addSalary: (salary) => ipcRenderer.invoke('db:addSalary', salary),

  // Settings
  getSettings: () => ipcRenderer.invoke('db:getSettings'),
  updateSetting: (key, value) => ipcRenderer.invoke('db:updateSetting', key, value),

  // Users
  getCurrentUser: (userId) => ipcRenderer.invoke('db:getCurrentUser', userId),
  updateUserAvatar: (userId, avatar) => ipcRenderer.invoke('db:updateUserAvatar', userId, avatar),

  // Purchase Items
  getPurchaseItems: () => ipcRenderer.invoke('db:getPurchaseItems'),
  addPurchaseItem: (item) => ipcRenderer.invoke('db:addPurchaseItem', item),
  updatePurchaseItem: (id, updates) => ipcRenderer.invoke('db:updatePurchaseItem', id, updates),
  deletePurchaseItem: (id) => ipcRenderer.invoke('db:deletePurchaseItem', id),

  // Branches
  getBranches: () => ipcRenderer.invoke('db:getBranches'),
  getAllBranches: () => ipcRenderer.invoke('db:getAllBranches'),
  addBranch: (branch) => ipcRenderer.invoke('db:addBranch', branch),
  updateBranch: (id, updates) => ipcRenderer.invoke('db:updateBranch', id, updates),
  deleteBranch: (id) => ipcRenderer.invoke('db:deleteBranch', id),
})

