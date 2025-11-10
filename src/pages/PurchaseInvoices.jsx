import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Chip,
  Grid,
  Autocomplete,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material'
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Search as SearchIcon,
  Remove as RemoveIcon,
  ShoppingCart as ShoppingCartIcon,
  Visibility as VisibilityIcon,
  Print as PrintIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'
import ConfirmationDialog from '../components/ConfirmationDialog'

export default function PurchaseInvoices() {
  const { branch: defaultBranch } = useAuth()
  const { showSuccess, showError, showWarning } = useNotification()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })
  const [purchaseInvoices, setPurchaseInvoices] = useState([])
  const [branches, setBranches] = useState([])
  const [open, setOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [viewInvoice, setViewInvoice] = useState(null)
  const printRef = useRef()

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])

  useEffect(() => {
    loadBranches()
    loadPurchaseInvoices()
    
    // Reload when window regains focus (e.g., after returning from PurchaseDebts page)
    const handleFocus = () => {
      loadPurchaseInvoices()
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [selectedBranch])

  const loadBranches = async () => {
    try {
      const allBranches = await dbService.getAllBranches() || []
      setBranches(allBranches)
    } catch (error) {
      console.error('Error loading branches:', error)
      setBranches([])
    }
  }

  const getBranchName = (branchId) => {
    if (!branchId) return '-'
    const branch = branches.find(b => b.id === branchId)
    return branch?.name || '-'
  }

  const loadPurchaseInvoices = async () => {
    try {
      const allInvoices = await dbService.getPurchaseInvoices(selectedBranch?.id) || []
      setPurchaseInvoices(allInvoices)
    } catch (error) {
      console.error('Error loading purchase invoices:', error)
      setPurchaseInvoices([])
    }
  }

  const handleDelete = async (id) => {
    setConfirmDialog({
      open: true,
      message: 'هل أنت متأكد من حذف هذه الفاتورة؟',
      onConfirm: async () => {
        try {
          await dbService.deletePurchaseInvoice(id)
          showSuccess('تم حذف فاتورة الشراء بنجاح')
          loadPurchaseInvoices()
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        } catch (error) {
          console.error('Error deleting purchase invoice:', error)
          showError('حدث خطأ أثناء حذف فاتورة الشراء')
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        }
      }
    })
  }

  const filteredInvoices = purchaseInvoices.filter(inv =>
    inv.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.supplier_name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            فواتير الشراء
          </Typography>
          <Typography variant="body2" color="text.secondary">
            إدارة فواتير الشراء من الموردين
          </Typography>
        </motion.div>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <BranchSelector 
            onBranchChange={setSelectedBranch}
            showAll={true}
          />
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedInvoice(null)
                setOpen(true)
              }}
              sx={{ borderRadius: 2 }}
            >
              فاتورة شراء جديدة
            </Button>
          </motion.div>
        </Box>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="بحث عن فاتورة شراء..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
            }}
          />
        </CardContent>
      </Card>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>رقم الفاتورة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>اسم المورد</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الفرع</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>المبلغ الإجمالي</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>المدفوع</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>المتبقي</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الحالة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>التاريخ</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filteredInvoices.map((invoice, index) => (
                <TableRow
                  key={invoice.id}
                  component={motion.tr}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.05 }}
                  sx={{
                    '&:hover': { bgcolor: 'action.hover' },
                    transition: 'all 0.2s',
                  }}
                >
                  <TableCell>{invoice.invoice_number}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{invoice.supplier_name}</TableCell>
                  <TableCell sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>{getBranchName(invoice.branch_id)}</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'success.main' }}>
                    {Number(invoice.final_amount || 0).toFixed(2)} ج.م
                  </TableCell>
                  <TableCell>
                    {Number(invoice.paid_amount || 0).toFixed(2)} ج.م
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: (invoice.remaining_amount || 0) > 0 ? 'error.main' : 'success.main' }}>
                    {Number(invoice.remaining_amount || 0).toFixed(2)} ج.م
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={invoice.status === 'paid' ? 'مدفوع' : 'أجل'}
                      color={invoice.status === 'paid' ? 'success' : 'warning'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {new Date(invoice.created_at).toLocaleDateString('ar-EG')}
                  </TableCell>
                  <TableCell>
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => {
                        setViewInvoice(invoice)
                        setViewDialogOpen(true)
                      }}
                      title="عرض الفاتورة"
                    >
                      <VisibilityIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => {
                        setSelectedInvoice(invoice)
                        setOpen(true)
                      }}
                      title="تعديل"
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      color="error"
                      onClick={() => handleDelete(invoice.id)}
                      title="حذف"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </AnimatePresence>
          </TableBody>
        </Table>
      </TableContainer>

      {filteredInvoices.length === 0 && (
        <Card sx={{ mt: 3, textAlign: 'center', py: 4 }}>
          <ShoppingCartIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
          <Typography variant="body2" color="text.secondary">
            لا توجد فواتير شراء
          </Typography>
        </Card>
      )}

      <PurchaseInvoiceDialog
        open={open}
        onClose={() => setOpen(false)}
        invoice={selectedInvoice}
        onSave={loadPurchaseInvoices}
      />

      {/* View Invoice Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">عرض فاتورة الشراء</Typography>
            <Button
              variant="outlined"
              startIcon={<PrintIcon />}
              onClick={() => {
                const printContent = printRef.current
                if (printContent) {
                  window.print()
                }
              }}
            >
              طباعة
            </Button>
          </Box>
        </DialogTitle>
        <DialogContent>
          <PurchaseInvoiceView invoice={viewInvoice} ref={printRef} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>إغلاق</Button>
        </DialogActions>
      </Dialog>

      {/* Print Component */}
      <div style={{ display: 'none' }}>
        <PurchaseInvoiceView ref={printRef} invoice={viewInvoice} />
      </div>

      <ConfirmationDialog
        open={confirmDialog.open}
        title="تأكيد الحذف"
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm || (() => {})}
        onCancel={() => setConfirmDialog({ open: false, message: '', onConfirm: null })}
      />
    </Box>
  )
}

function PurchaseInvoiceDialog({ open, onClose, invoice, onSave }) {
  const { branch } = useAuth()
  const { showSuccess, showError, showWarning } = useNotification()
  const [formData, setFormData] = useState({
    supplier_id: null,
    supplier_name: '',
    items: [],
    discount: 0,
    tax: 0,
    paid_amount: 0,
    branch_id: null,
  })
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [branches, setBranches] = useState([])
  const [purchaseItems, setPurchaseItems] = useState([])
  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      try {
        // تحميل المنتجات حسب الفرع المحدد في formData أو الفرع الافتراضي
        const branchIdToUse = formData.branch_id || branch?.id
        const [allProducts, allSuppliers, allBranches, allPurchaseItems] = await Promise.all([
          dbService.getProducts(branchIdToUse) || [],
          dbService.getSuppliers(branchIdToUse) || [],
          dbService.getAllBranches() || [],
          dbService.getPurchaseItems() || []
        ])
        // فلترة المنتجات: فقط منتجات الفرع المحدد
        const filteredProducts = branchIdToUse 
          ? allProducts.filter(p => p.branch_id === branchIdToUse)
          : allProducts
        setProducts(filteredProducts)
        setSuppliers(allSuppliers)
        setBranches(allBranches.filter(b => b.is_active))
        setPurchaseItems(allPurchaseItems)
      } catch (error) {
        console.error('Error loading data:', error)
        setProducts([])
        setSuppliers([])
        setBranches([])
        setPurchaseItems([])
      }
    }
    if (open) {
      loadData()
    }
  }, [open, branch, formData.branch_id])

  useEffect(() => {
    if (invoice) {
      setFormData({
        supplier_id: invoice.supplier_id || null,
        supplier_name: invoice.supplier_name || '',
        items: invoice.items || [],
        discount: invoice.discount || 0,
        tax: invoice.tax || 0,
        paid_amount: invoice.paid_amount || 0,
        branch_id: invoice.branch_id || branch?.id || null,
      })
    } else {
      setFormData({
        supplier_id: null,
        supplier_name: '',
        items: [],
        discount: 0,
        tax: 0,
        paid_amount: 0,
        branch_id: branch?.id || null,
      })
    }
  }, [invoice, open, branch])

  const handleAddNewProduct = () => {
    const newItem = {
      product_id: null,
      product_name: '',
      purchase_item_id: null,
      barcode: '',
      quantity: 1,
      unit_price: 0,
      sale_price: 0,
      total_price: 0,
      unit: 'قطعة',
      isNew: true,
    }
    setFormData({
      ...formData,
      items: [...formData.items, newItem],
    })
  }

  const handleRemoveItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index),
    })
  }

  const handleUpdateItem = (index, field, value) => {
    const updatedItems = [...formData.items]
    const item = updatedItems[index]
    
    if (field === 'quantity') {
      item.quantity = parseInt(value) || 1
      item.total_price = (item.quantity || 1) * (item.unit_price || 0)
    } else if (field === 'unit_price') {
      item.unit_price = parseFloat(value) || 0
      item.total_price = (item.quantity || 1) * item.unit_price
    } else if (field === 'sale_price') {
      item.sale_price = parseFloat(value) || 0
    } else if (field === 'barcode') {
      item.barcode = value
    } else if (field === 'product_name') {
      item.product_name = value
      // Check if product exists
      const existingProduct = products.find(p => 
        p.name.toLowerCase() === value.toLowerCase()
      )
      if (existingProduct) {
        item.product_id = existingProduct.id
        item.unit_price = existingProduct.cost || existingProduct.price || 0
        item.sale_price = existingProduct.price || 0
        item.barcode = existingProduct.barcode || ''
        item.unit = existingProduct.unit || 'قطعة'
        item.isNew = false
        item.total_price = (item.quantity || 1) * item.unit_price
      } else {
        item.product_id = null
        item.isNew = true
      }
    } else if (field === 'purchase_item_id') {
      const purchaseItem = purchaseItems.find(pi => pi.id === parseInt(value))
      if (purchaseItem) {
        item.purchase_item_id = purchaseItem.id
        item.product_name = purchaseItem.name
        item.unit = purchaseItem.unit || 'قطعة'
        // Check if this purchase item exists in products
        const existingProduct = products.find(p => 
          p.name.toLowerCase() === purchaseItem.name.toLowerCase()
        )
        if (existingProduct) {
          item.product_id = existingProduct.id
          item.unit_price = existingProduct.cost || existingProduct.price || 0
          item.sale_price = existingProduct.price || 0
          item.barcode = existingProduct.barcode || ''
          item.isNew = false
        } else {
          item.product_id = null
          item.isNew = true
        }
        item.total_price = (item.quantity || 1) * (item.unit_price || 0)
      } else {
        item.purchase_item_id = null
      }
    }
    
    updatedItems[index] = item
    setFormData({ ...formData, items: updatedItems })
  }

  const handleSave = async () => {
    if (!formData.supplier_id && !formData.supplier_name) {
      showWarning('يرجى اختيار مورد')
      return
    }

    if (formData.items.length === 0) {
      showWarning('يرجى إضافة منتج واحد على الأقل')
      return
    }

    try {
      // Create new products for items marked as new
      const processedItems = []
      for (const item of formData.items) {
        if (item.isNew && !item.product_id && item.product_name) {
          // Create new product - MUST have branch_id
          if (!formData.branch_id) {
            showWarning('يرجى اختيار الفرع أولاً')
            return
          }
          const newProduct = await dbService.addProduct({
            name: item.product_name,
            barcode: item.barcode || '',
            cost: item.unit_price || 0,
            price: item.sale_price || item.unit_price || 0,
            quantity: item.quantity || 0,
            unit: item.unit || 'قطعة',
            category: '',
            description: '',
            branch_id: formData.branch_id, // إضافة branch_id إجباري
          })
          processedItems.push({
            product_id: newProduct.id,
            product_name: newProduct.name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.quantity * item.unit_price,
            unit: item.unit,
          })
        } else if (item.product_id) {
          // Existing product - update quantity ONLY if same branch
          const product = products.find(p => p.id === item.product_id)
          if (product) {
            // التأكد من أن المنتج من نفس الفرع
            if (formData.branch_id && product.branch_id !== formData.branch_id) {
              showWarning(`المنتج ${product.name} لا ينتمي للفرع المحدد`)
              return
            }
            const newQuantity = (product.quantity || 0) + (item.quantity || 0)
            await dbService.updateProduct(product.id, { 
              quantity: newQuantity,
              branch_id: formData.branch_id || product.branch_id // الحفاظ على branch_id
            })
          }
          processedItems.push({
            product_id: item.product_id,
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.quantity * item.unit_price,
            unit: item.unit,
          })
        } else if (item.isNew && item.product_name) {
          // New product without ID - MUST have branch_id
          if (!formData.branch_id) {
            showWarning('يرجى اختيار الفرع أولاً')
            return
          }
          const newProduct = await dbService.addProduct({
            name: item.product_name,
            barcode: item.barcode || '',
            cost: item.unit_price || 0,
            price: item.sale_price || item.unit_price || 0,
            quantity: item.quantity || 0,
            unit: item.unit || 'قطعة',
            category: '',
            description: '',
            branch_id: formData.branch_id, // إضافة branch_id إجباري
          })
          processedItems.push({
            product_id: newProduct.id,
            product_name: newProduct.name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.quantity * item.unit_price,
            unit: item.unit,
          })
        }
      }

      const totalAmount = processedItems.reduce((sum, item) => sum + (item.total_price || 0), 0)
      const finalAmount = totalAmount - (formData.discount || 0) + (formData.tax || 0)
      const paidAmount = formData.paid_amount || 0
      const remainingAmount = Math.max(0, finalAmount - paidAmount)

      const invoiceData = {
        ...formData,
        items: processedItems,
        total_amount: totalAmount,
        final_amount: finalAmount,
        paid_amount: paidAmount,
        remaining_amount: remainingAmount,
        status: remainingAmount > 0 ? 'credit' : 'paid',
        user_id: 1,
      }

      if (invoice) {
        // Update existing invoice
        // await dbService.updatePurchaseInvoice(invoice.id, invoiceData)
      } else {
        await dbService.addPurchaseInvoice(invoiceData)
      }

      showSuccess('تم حفظ فاتورة الشراء بنجاح')
      onSave()
      onClose()
    } catch (error) {
      console.error('Error saving purchase invoice:', error)
      showError('حدث خطأ أثناء حفظ فاتورة الشراء')
    }
  }

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + (item.total_price || 0), 0)
    const total = subtotal - formData.discount + formData.tax
    return { subtotal, total }
  }

  const { subtotal, total } = calculateTotals()

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
        <DialogTitle>
          {invoice ? 'تعديل فاتورة الشراء' : 'فاتورة شراء جديدة'}
        </DialogTitle>
        <DialogContent sx={{ maxHeight: '80vh', overflowY: 'auto' }}>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>الفرع *</InputLabel>
                <Select
                  value={formData.branch_id || ''}
                  label="الفرع *"
                  onChange={async (e) => {
                    const newBranchId = e.target.value
                    setFormData({ ...formData, branch_id: newBranchId })
                    // إعادة تحميل المنتجات عند تغيير الفرع
                    if (newBranchId) {
                      try {
                        const prods = await dbService.getProducts(newBranchId) || []
                        const filteredProducts = prods.filter(p => p.branch_id === newBranchId)
                        setProducts(filteredProducts)
                      } catch (err) {
                        console.error('Error loading products:', err)
                        setProducts([])
                      }
                    } else {
                      setProducts([])
                    }
                  }}
                  required
                >
                  {branches.map((br) => (
                    <MenuItem key={br.id} value={br.id}>
                      {br.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Autocomplete
                options={suppliers}
                getOptionLabel={(option) => option.name || ''}
                value={suppliers.find(s => s.id === formData.supplier_id) || null}
                onChange={(event, newValue) => {
                  if (newValue) {
                    setFormData({
                      ...formData,
                      supplier_id: newValue.id,
                      supplier_name: newValue.name,
                    })
                  } else {
                    setFormData({
                      ...formData,
                      supplier_id: null,
                      supplier_name: '',
                    })
                  }
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="اختر مورد"
                    placeholder="ابحث عن مورد..."
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => setSupplierDialogOpen(true)}
                sx={{ height: '56px' }}
              >
                إضافة مورد جديد
              </Button>
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* قائمة المنتجات */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              المنتجات ({formData.items.length})
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell sx={{ fontWeight: 700 }}>اسم المنتج</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="center">الكود</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="center">الكمية</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="center">سعر الشراء</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="center">سعر البيع</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="center">الإجمالي</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="center">الإجراءات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {/* المنتجات المضافة */}
                  {formData.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        {item.isNew ? (
                          <Autocomplete
                            size="small"
                            options={purchaseItems}
                            getOptionLabel={(option) => option.name || ''}
                            value={purchaseItems.find(pi => pi.id === item.purchase_item_id) || null}
                            onChange={(event, newValue) => {
                              if (newValue) {
                                handleUpdateItem(index, 'purchase_item_id', newValue.id)
                              } else {
                                handleUpdateItem(index, 'purchase_item_id', null)
                                handleUpdateItem(index, 'product_name', '')
                              }
                            }}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                placeholder="اختر من أصناف المشتريات..."
                                fullWidth
                              />
                            )}
                            freeSolo
                            onInputChange={(event, newInputValue) => {
                              if (newInputValue && !purchaseItems.find(pi => pi.name === newInputValue)) {
                                handleUpdateItem(index, 'product_name', newInputValue)
                              }
                            }}
                          />
                        ) : (
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {item.product_name}
                            </Typography>
                            <Chip
                              label={item.unit}
                              size="small"
                              sx={{ mt: 0.5 }}
                              color="primary"
                              variant="outlined"
                            />
                          </Box>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <TextField
                          size="small"
                          value={item.barcode || ''}
                          onChange={(e) => handleUpdateItem(index, 'barcode', e.target.value)}
                          placeholder="الكود..."
                          sx={{ width: 120 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <TextField
                          type="number"
                          size="small"
                          value={item.quantity || 1}
                          onChange={(e) => handleUpdateItem(index, 'quantity', e.target.value)}
                          inputProps={{ min: 1 }}
                          sx={{ width: 80 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <TextField
                          type="number"
                          size="small"
                          value={item.unit_price || 0}
                          onChange={(e) => handleUpdateItem(index, 'unit_price', e.target.value)}
                          inputProps={{ min: 0, step: 0.01 }}
                          sx={{ width: 100 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <TextField
                          type="number"
                          size="small"
                          value={item.sale_price || 0}
                          onChange={(e) => handleUpdateItem(index, 'sale_price', e.target.value)}
                          inputProps={{ min: 0, step: 0.01 }}
                          sx={{ width: 100 }}
                          placeholder="سعر البيع"
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>
                          {item.total_price?.toFixed(2) || '0.00'} ج.م
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleRemoveItem(index)}
                        >
                          <RemoveIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                  
                  {/* صف إضافة منتج جديد */}
                  <TableRow sx={{ bgcolor: 'grey.50' }}>
                    <TableCell colSpan={8}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={handleAddNewProduct}
                      >
                        إضافة منتج جديد
                      </Button>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* الملخص */}
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="الخصم"
                type="number"
                value={formData.discount}
                onChange={(e) => setFormData({ ...formData, discount: parseFloat(e.target.value) || 0 })}
                inputProps={{ min: 0 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="الضريبة"
                type="number"
                value={formData.tax}
                onChange={(e) => setFormData({ ...formData, tax: parseFloat(e.target.value) || 0 })}
                inputProps={{ min: 0 }}
              />
            </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="المدفوع الآن"
              type="number"
              value={formData.paid_amount}
              onChange={(e) => setFormData({ ...formData, paid_amount: Math.max(0, parseFloat(e.target.value) || 0) })}
              inputProps={{ min: 0 }}
              helperText="سيتم حساب الباقي تلقائياً"
            />
          </Grid>
          </Grid>

          <Card sx={{ mt: 3, bgcolor: 'primary.50', p: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">
                  المجموع الفرعي:
                </Typography>
              </Grid>
              <Grid item xs={6} sx={{ textAlign: 'left' }}>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  {subtotal.toFixed(2)} ج.م
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">
                  الخصم:
                </Typography>
              </Grid>
              <Grid item xs={6} sx={{ textAlign: 'left' }}>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  -{formData.discount.toFixed(2)} ج.م
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">
                  الضريبة:
                </Typography>
              </Grid>
              <Grid item xs={6} sx={{ textAlign: 'left' }}>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  +{formData.tax.toFixed(2)} ج.م
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
              </Grid>
              <Grid item xs={6}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  الإجمالي:
                </Typography>
              </Grid>
              <Grid item xs={6} sx={{ textAlign: 'left' }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
                  {total.toFixed(2)} ج.م
                </Typography>
              </Grid>
            </Grid>
          </Card>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>إلغاء</Button>
          <Button variant="contained" onClick={handleSave} disabled={formData.items.length === 0}>
            حفظ الفاتورة
          </Button>
        </DialogActions>
      </Dialog>

      <SupplierDialog
        open={supplierDialogOpen}
        onClose={() => setSupplierDialogOpen(false)}
        supplier={null}
        onSave={async () => {
          try {
            const allSuppliers = await dbService.getSuppliers() || []
            setSuppliers(allSuppliers)
            setSupplierDialogOpen(false)
          } catch (error) {
            console.error('Error loading suppliers:', error)
          }
        }}
      />
    </>
  )
}

function SupplierDialog({ open, onClose, supplier, onSave }) {
  const { showSuccess, showError } = useNotification()
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  })

  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (supplier) {
      setFormData({
        name: supplier.name || '',
        phone: supplier.phone || '',
        email: supplier.email || '',
        address: supplier.address || '',
        notes: supplier.notes || '',
      })
    } else {
      setFormData({
        name: '',
        phone: '',
        email: '',
        address: '',
        notes: '',
      })
    }
    setErrors({})
  }, [supplier, open])

  const validate = () => {
    const newErrors = {}
    if (!formData.name.trim()) newErrors.name = 'اسم المورد مطلوب'
    return newErrors
  }

  const handleSave = async () => {
    const newErrors = validate()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      if (supplier) {
        await dbService.updateSupplier(supplier.id, formData)
      } else {
        await dbService.addSupplier(formData)
      }

      showSuccess(supplier ? 'تم تحديث المورد بنجاح' : 'تم إضافة المورد بنجاح')
      onSave()
      onClose()
    } catch (error) {
      console.error('Error saving supplier:', error)
      showError('حدث خطأ أثناء حفظ المورد')
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {supplier ? 'تعديل مورد' : 'إضافة مورد جديد'}
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="اسم المورد *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              error={!!errors.name}
              helperText={errors.name}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="رقم الهاتف"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="البريد الإلكتروني"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="العنوان"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="ملاحظات"
              multiline
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إلغاء</Button>
        <Button variant="contained" onClick={handleSave}>
          حفظ وإضافة
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const PurchaseInvoiceView = React.forwardRef(({ invoice }, ref) => {
  if (!invoice) return null

  const totalAmount = invoice.items?.reduce((sum, item) => sum + (item.total_price || 0), 0) || 0
  const finalAmount = totalAmount - (invoice.discount || 0) + (invoice.tax || 0)

  return (
    <div ref={ref} style={{ padding: '20px', fontFamily: 'Arial', direction: 'rtl' }}>
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ mb: 1, fontWeight: 700 }}>
          فاتورة شراء #{invoice.invoice_number}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          تاريخ: {new Date(invoice.created_at).toLocaleDateString('ar-EG')}
        </Typography>
      </Box>

      <Divider sx={{ my: 2 }} />

      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
          معلومات المورد
        </Typography>
        <Typography variant="body1">
          <strong>الاسم:</strong> {invoice.supplier_name || 'غير محدد'}
        </Typography>
      </Box>

      <Divider sx={{ my: 2 }} />

      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          المنتجات
        </Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.100' }}>
                <TableCell sx={{ fontWeight: 700 }}>اسم المنتج</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">الكمية</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">سعر الوحدة</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">الإجمالي</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {invoice.items?.map((item, index) => (
                <TableRow key={index}>
                  <TableCell>{item.product_name}</TableCell>
                  <TableCell align="center">{item.quantity}</TableCell>
                  <TableCell align="center">{item.unit_price?.toFixed(2)} ج.م</TableCell>
                  <TableCell align="center">{item.total_price?.toFixed(2)} ج.م</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Divider sx={{ my: 2 }} />

      <Box sx={{ textAlign: 'left', ml: 'auto', width: '300px' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body1">المجموع الفرعي:</Typography>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {totalAmount.toFixed(2)} ج.م
          </Typography>
        </Box>
        {invoice.discount > 0 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body1">الخصم:</Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              -{invoice.discount.toFixed(2)} ج.م
            </Typography>
          </Box>
        )}
        {invoice.tax > 0 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body1">الضريبة:</Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              +{invoice.tax.toFixed(2)} ج.م
            </Typography>
          </Box>
        )}
        <Divider sx={{ my: 1 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            الإجمالي النهائي:
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
            {finalAmount.toFixed(2)} ج.م
          </Typography>
        </Box>
      </Box>
    </div>
  )
})
