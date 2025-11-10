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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Autocomplete,
  Divider,
} from '@mui/material'
import {
  Add as AddIcon,
  Print as PrintIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Search as SearchIcon,
  CreditCard as CreditCardIcon,
  Remove as RemoveIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useReactToPrint } from 'react-to-print'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'
import ConfirmationDialog from '../components/ConfirmationDialog'

export default function Invoices() {
  const { branch: defaultBranch } = useAuth()
  const { showSuccess, showError } = useNotification()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [invoices, setInvoices] = useState([])
  const [branches, setBranches] = useState([])
  const [open, setOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [viewInvoice, setViewInvoice] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })
  const printRef = useRef()

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])

  useEffect(() => {
    loadBranches()
    loadInvoices()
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

  const loadInvoices = async () => {
    try {
      const allInvoices = await dbService.getInvoices(selectedBranch?.id) || []
      setInvoices(allInvoices)
    } catch (error) {
      console.error('Error loading invoices:', error)
      setInvoices([])
    }
  }

  const handleDelete = async (id) => {
    setConfirmDialog({
      open: true,
      message: 'هل أنت متأكد من حذف هذه الفاتورة؟',
      onConfirm: async () => {
        try {
          await dbService.deleteInvoice(id)
          showSuccess('تم حذف الفاتورة بنجاح')
          loadInvoices()
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        } catch (error) {
          console.error('Error deleting invoice:', error)
          showError('حدث خطأ أثناء حذف الفاتورة')
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        }
      }
    })
  }

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
  })

  const filteredInvoices = invoices.filter(inv =>
    inv.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            فواتير المبيعات
          </Typography>
          <Typography variant="body2" color="text.secondary">
            إدارة فواتير المبيعات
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
              فاتورة جديدة
            </Button>
          </motion.div>
        </Box>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="بحث عن فاتورة..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
            }}
            sx={{ mb: 2 }}
          />
        </CardContent>
      </Card>

      <TableContainer 
        component={Paper}
        sx={{
          borderRadius: 2,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          overflow: 'hidden',
        }}
      >
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>رقم الفاتورة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>اسم العميل</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الفرع</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>المبلغ الإجمالي</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>التاريخ</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الحالة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }} align="center">الإجراءات</TableCell>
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
                  <TableCell sx={{ fontSize: '0.95rem' }}>{invoice.invoice_number}</TableCell>
                  <TableCell sx={{ fontSize: '0.95rem', fontWeight: 600 }}>{invoice.customer_name || 'غير محدد'}</TableCell>
                  <TableCell sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>{getBranchName(invoice.branch_id)}</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'primary.main', fontSize: '0.95rem' }}>{invoice.final_amount?.toFixed(2)} ج.م</TableCell>
                  <TableCell sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>
                    {new Date(invoice.created_at).toLocaleDateString('ar-EG')}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={
                        invoice.status === 'completed' 
                          ? 'مكتملة' 
                          : invoice.payment_method === 'debt'
                          ? 'دين'
                          : 'معلقة'
                      }
                      color={
                        invoice.status === 'completed' 
                          ? 'success' 
                          : invoice.payment_method === 'debt'
                          ? 'warning'
                          : 'default'
                      }
                      size="small"
                      sx={{ fontWeight: 500 }}
                    />
                  </TableCell>
                  <TableCell align="center">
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
          <Typography variant="body2" color="text.secondary">
            لا توجد فواتير
          </Typography>
        </Card>
      )}

      <InvoiceDialog
        open={open}
        onClose={() => setOpen(false)}
        invoice={selectedInvoice}
        onSave={loadInvoices}
        branches={branches}
      />

      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">عرض فاتورة المبيعات</Typography>
            <Button
              variant="outlined"
              startIcon={<PrintIcon />}
              onClick={handlePrint}
            >
              طباعة
            </Button>
          </Box>
        </DialogTitle>
        <DialogContent>
          <InvoicePrint ref={printRef} invoice={viewInvoice} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>إغلاق</Button>
        </DialogActions>
      </Dialog>

      <div style={{ display: 'none' }}>
        <InvoicePrint ref={printRef} invoice={viewInvoice} />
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

function InvoiceDialog({ open, onClose, invoice, onSave, branches }) {
  const { branch } = useAuth()
  const { showSuccess, showError, showWarning } = useNotification()
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    items: [],
    discount: 0,
    tax: 0,
    payment_method: 'cash',
    due_date: '',
    paid_amount: 0,
    branch_id: null,
  })
  
  // استخدام useRef لتخزين المنتج المختار مؤقتاً
  const productInputRef = useRef(null)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [selectedQuantity, setSelectedQuantity] = useState(1)
  const [products, setProducts] = useState([])
  const [autocompleteKey, setAutocompleteKey] = useState(0)

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const branchIdToUse = formData.branch_id || branch?.id
        if (!branchIdToUse) {
          setProducts([])
          return
        }
        const allProducts = await dbService.getProducts(branchIdToUse) || []
        // فلترة صارمة: فقط منتجات الفرع المحدد والكمية المتاحة أكبر من صفر
        const filteredProducts = allProducts.filter(p => 
          p.branch_id === branchIdToUse && (p.quantity || 0) > 0
        )
        setProducts(filteredProducts)
      } catch (error) {
        console.error('Error loading products:', error)
        setProducts([])
      }
    }
    if (open) {
      loadProducts()
    }
  }, [open, formData.branch_id, branch])

  useEffect(() => {
    if (invoice) {
      setFormData({
        customer_name: invoice.customer_name || '',
        customer_phone: invoice.customer_phone || '',
        items: invoice.items || [],
        discount: invoice.discount || 0,
        tax: invoice.tax || 0,
        payment_method: invoice.payment_method || 'cash',
        due_date: invoice.due_date || '',
        paid_amount: invoice.paid_amount || 0,
        branch_id: invoice.branch_id || branch?.id || null,
      })
    } else {
      setFormData({
        customer_name: '',
        customer_phone: '',
        items: [],
        discount: 0,
        tax: 0,
        payment_method: 'cash',
        due_date: '',
        paid_amount: 0,
        branch_id: branch?.id || null,
      })
    }
    setSelectedProduct(null)
    setSelectedQuantity(1)
    setAutocompleteKey(prev => prev + 1)
  }, [invoice, open, branch])

  // تغيير الفرع - إعادة تحميل المنتجات
  const handleBranchChange = async (branchId) => {
    setFormData(prev => ({ ...prev, branch_id: branchId }))
    if (branchId) {
      try {
        const prods = await dbService.getProducts(branchId) || []
        // فلترة صارمة: فقط منتجات الفرع المحدد والكمية المتاحة أكبر من صفر
        const filteredProducts = prods.filter(p => 
          p.branch_id === branchId && (p.quantity || 0) > 0
        )
        setProducts(filteredProducts)
      } catch (err) {
        console.error('Error loading products:', err)
        setProducts([])
      }
    } else {
      setProducts([])
    }
  }

  // إضافة منتج جديد - كل منتج مستقل تماماً
  const handleAddProduct = () => {
    // التحقق من وجود منتج مختار
    if (!selectedProduct) {
      showWarning('يرجى اختيار منتج أولاً')
      return
    }

    // حفظ القيم في متغيرات محلية فوراً (قبل أي تحديث state)
    const currentProductId = parseInt(selectedProduct.id)
    const currentProductName = String(selectedProduct.name || '').trim()
    const currentProductPrice = parseFloat(selectedProduct.price) || 0
    const currentProductQuantity = parseInt(selectedProduct.quantity) || 0
    const currentProductUnit = String(selectedProduct.unit || 'قطعة').trim()
    const currentQuantityToAdd = parseInt(selectedQuantity) || 1

    // التحقق من صحة البيانات
    if (!currentProductId || isNaN(currentProductId)) {
      showError('خطأ: المنتج المختار لا يحتوي على معرف صحيح')
      return
    }

    if (currentQuantityToAdd < 1) {
      showWarning('الكمية يجب أن تكون أكبر من صفر')
      return
    }

    if (currentQuantityToAdd > currentProductQuantity) {
      showWarning(`الكمية المتاحة: ${currentProductQuantity}`)
      return
    }

    // التحقق من إجمالي الكمية المطلوبة (من جميع الصفوف)
    setFormData(prevData => {
      const currentItems = Array.isArray(prevData.items) ? [...prevData.items] : []
      
      // حساب إجمالي الكمية المطلوبة من هذا المنتج (من جميع الصفوف)
      const totalQuantityRequested = currentItems
        .filter(item => item && item.product_id && parseInt(item.product_id) === currentProductId)
        .reduce((sum, item) => sum + (parseInt(item.quantity) || 0), 0)
      
      const newTotalQuantity = totalQuantityRequested + currentQuantityToAdd
      
      // التحقق من أن إجمالي الكمية المطلوبة لا يتجاوز المتاح
      if (newTotalQuantity > currentProductQuantity) {
        showWarning(`الكمية المتاحة: ${currentProductQuantity}. المطلوب: ${newTotalQuantity}`)
        return prevData
      }

      // إضافة المنتج كعنصر جديد تماماً (كل منتج صف منفصل)
      const newItem = {
        product_id: currentProductId,
        product_name: currentProductName,
        quantity: currentQuantityToAdd,
        unit_price: currentProductPrice,
        total_price: currentQuantityToAdd * currentProductPrice,
        unit: currentProductUnit,
      }

      // إضافة المنتج الجديد إلى القائمة
      const updatedItems = [...currentItems, newItem]

      return {
        ...prevData,
        items: updatedItems
      }
    })

    // مسح الحقول فوراً بعد تحديث state
    setSelectedProduct(null)
    setSelectedQuantity(1)
    setAutocompleteKey(prev => prev + 1)
    
    // التأكد من مسح Autocomplete بعد التحديث
    setTimeout(() => {
      if (productInputRef.current) {
        productInputRef.current.value = ''
      }
    }, 50)
  }

  const handleRemoveItem = (index) => {
    setFormData(prevData => ({
      ...prevData,
      items: prevData.items.filter((_, i) => i !== index),
    }))
  }

  const handleUpdateItem = (index, field, value) => {
    setFormData(prevData => {
      const updatedItems = [...prevData.items]
      const item = { ...updatedItems[index] }
      
      if (field === 'quantity') {
        const quantity = parseInt(value) || 1
        if (quantity < 1) {
          showWarning('الكمية يجب أن تكون أكبر من صفر')
          return prevData
        }
        
        // البحث عن المنتج الأصلي للتحقق من الكمية المتاحة
        const product = products.find(p => parseInt(p.id) === parseInt(item.product_id))
        if (product) {
          // حساب إجمالي الكمية المطلوبة من هذا المنتج (من جميع الصفوف عدا الصف الحالي)
          const totalQuantityRequested = updatedItems
            .filter((itm, idx) => idx !== index && itm && itm.product_id && parseInt(itm.product_id) === parseInt(item.product_id))
            .reduce((sum, itm) => sum + (parseInt(itm.quantity) || 0), 0)
          
          const newTotalQuantity = totalQuantityRequested + quantity
          
          if (newTotalQuantity > product.quantity) {
            showWarning(`الكمية المتاحة: ${product.quantity}. المطلوب: ${newTotalQuantity}`)
            return prevData
          }
        }
        
        item.quantity = quantity
        item.total_price = quantity * (parseFloat(item.unit_price) || 0)
      } else if (field === 'unit_price') {
        const unitPrice = parseFloat(value) || 0
        if (unitPrice < 0) {
          showWarning('السعر يجب أن يكون أكبر من أو يساوي صفر')
          return prevData
        }
        item.unit_price = unitPrice
        item.total_price = (parseInt(item.quantity) || 1) * unitPrice
      }
      
      updatedItems[index] = item
      return {
        ...prevData,
        items: updatedItems,
      }
    })
  }

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => {
      const quantity = parseInt(item.quantity) || 0
      const unitPrice = parseFloat(item.unit_price) || 0
      return sum + (quantity * unitPrice)
    }, 0)
    
    const discount = Math.max(0, parseFloat(formData.discount) || 0)
    const tax = Math.max(0, parseFloat(formData.tax) || 0)
    const total = Math.max(0, subtotal - discount + tax)
    const paid = Math.max(0, Math.min(parseFloat(formData.paid_amount) || 0, total))
    const remaining = Math.max(0, total - paid)
    
    return { subtotal, total, paid, remaining }
  }

  const handleSave = async () => {
    if (formData.items.length === 0) {
      showWarning('يرجى إضافة منتج واحد على الأقل')
      return
    }

    if (!formData.branch_id) {
      showWarning('يرجى اختيار الفرع')
      return
    }

    if (formData.payment_method === 'debt' && !formData.customer_name?.trim()) {
      showWarning('يرجى إدخال اسم العميل عند الشراء بالدين')
      return
    }

    if (formData.discount < 0 || formData.tax < 0 || formData.paid_amount < 0) {
      showWarning('القيم المالية لا يمكن أن تكون سالبة')
      return
    }

    try {
      // التحقق من الكميات المتاحة - فقط منتجات الفرع المحدد
      if (!formData.branch_id) {
        showWarning('يرجى اختيار الفرع أولاً')
        return
      }
      const allProducts = await dbService.getProducts(formData.branch_id) || []
      // فلترة صارمة: فقط منتجات الفرع المحدد
      const branchProducts = allProducts.filter(p => p.branch_id === formData.branch_id)
      for (const item of formData.items) {
        const product = branchProducts.find(p => parseInt(p.id) === parseInt(item.product_id))
        if (!product) {
          showError(`المنتج ${item.product_name} غير موجود في مخزون هذا الفرع`)
          return
        }
        // التأكد من أن المنتج من نفس الفرع
        if (product.branch_id !== formData.branch_id) {
          showError(`المنتج ${item.product_name} لا ينتمي لهذا الفرع`)
          return
        }
        if (parseInt(item.quantity) > product.quantity) {
          showWarning(`الكمية المتاحة لـ ${item.product_name} هي ${product.quantity}`)
          return
        }
      }

      // إعادة حساب الأسعار
      const items = formData.items.map(item => {
        const quantity = parseInt(item.quantity) || 1
        const unitPrice = parseFloat(item.unit_price) || 0
        return {
          ...item,
          quantity: quantity,
          unit_price: unitPrice,
          total_price: quantity * unitPrice,
        }
      })

      const totalAmount = items.reduce((sum, item) => sum + (item.total_price || 0), 0)
      const discount = Math.max(0, parseFloat(formData.discount) || 0)
      const tax = Math.max(0, parseFloat(formData.tax) || 0)
      const finalAmount = Math.max(0, totalAmount - discount + tax)
      const paidAmount = Math.max(0, Math.min(parseFloat(formData.paid_amount) || 0, finalAmount))
      const remainingAmount = Math.max(0, finalAmount - paidAmount)

      const invoiceData = {
        ...formData,
        items,
        total_amount: totalAmount,
        discount: discount,
        tax: tax,
        final_amount: finalAmount,
        paid_amount: paidAmount,
        remaining_amount: remainingAmount,
        user_id: 1,
        status: remainingAmount > 0 && formData.payment_method === 'debt' ? 'pending' : 'completed',
      }

      if (invoice) {
        await dbService.updateInvoice(invoice.id, invoiceData)
        showSuccess('تم تحديث الفاتورة بنجاح')
      } else {
        const newInvoice = await dbService.addInvoice(invoiceData)
        
        if (remainingAmount > 0 && formData.payment_method === 'debt') {
          await dbService.addDebt({
            branch_id: formData.branch_id,
            customer_name: formData.customer_name,
            customer_phone: formData.customer_phone,
            total_amount: remainingAmount,
            invoice_id: newInvoice.id,
            due_date: formData.due_date,
            notes: `فاتورة رقم ${newInvoice.invoice_number} - باقي: ${remainingAmount.toFixed(2)} ج.م`,
          })
        }
        showSuccess('تم إنشاء الفاتورة بنجاح')
      }

      onSave()
      onClose()
    } catch (error) {
      console.error('Error saving invoice:', error)
      showError('حدث خطأ أثناء حفظ الفاتورة')
    }
  }

  const { subtotal, total, paid, remaining } = calculateTotals()
  const isDebtPayment = formData.payment_method === 'debt'

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        {invoice ? 'تعديل الفاتورة' : 'فاتورة جديدة'}
      </DialogTitle>
      <DialogContent sx={{ maxHeight: '80vh', overflowY: 'auto' }}>
        {isDebtPayment && (
          <Alert severity="info" sx={{ mb: 2 }}>
            سيتم إنشاء دين تلقائياً للعميل عند حفظ الفاتورة
          </Alert>
        )}
        
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth required>
              <InputLabel>الفرع *</InputLabel>
              <Select
                value={formData.branch_id || ''}
                label="الفرع *"
                onChange={(e) => handleBranchChange(e.target.value)}
                error={!formData.branch_id}
              >
                {branches.filter(b => b.is_active).map((br) => (
                  <MenuItem key={br.id} value={br.id}>
                    {br.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="اسم العميل"
              value={formData.customer_name}
              onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
              required={isDebtPayment}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="رقم الهاتف"
              value={formData.customer_phone}
              onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>طريقة الدفع</InputLabel>
              <Select
                value={formData.payment_method}
                label="طريقة الدفع"
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
              >
                <MenuItem value="cash">نقدي</MenuItem>
                <MenuItem value="card">بطاقة</MenuItem>
                <MenuItem value="debt">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CreditCardIcon fontSize="small" />
                    دين (آجل)
                  </Box>
                </MenuItem>
              </Select>
            </FormControl>
          </Grid>
          {isDebtPayment && (
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="تاريخ الاستحقاق"
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          )}
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            إضافة منتجات
          </Typography>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6}>
              <Autocomplete
                key={`product-autocomplete-${autocompleteKey}`}
                options={products}
                getOptionLabel={(option) => option ? `${option.name || ''} - ${(option.price || 0).toFixed(2)} ج.م (متوفر: ${option.quantity || 0})` : ''}
                value={selectedProduct}
                onChange={(event, newValue) => {
                  setSelectedProduct(newValue)
                  if (newValue) {
                    setSelectedQuantity(1)
                  } else {
                    setSelectedProduct(null)
                  }
                }}
                isOptionEqualToValue={(option, value) => {
                  if (!option || !value) return false
                  const optionId = parseInt(option.id)
                  const valueId = parseInt(value.id)
                  return !isNaN(optionId) && !isNaN(valueId) && optionId === valueId
                }}
                getOptionKey={(option) => `product-${option.id}`}
                filterOptions={(options, { inputValue }) => {
                  const searchTerm = inputValue.toLowerCase()
                  return options.filter(option => 
                    option.name?.toLowerCase().includes(searchTerm) ||
                    option.barcode?.toLowerCase().includes(searchTerm)
                  )
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="اختر منتج"
                    placeholder="ابحث بالاسم أو الباركود..."
                    inputRef={productInputRef}
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={2}>
              <TextField
                fullWidth
                label="العدد"
                type="number"
                value={selectedQuantity}
                onChange={(e) => {
                  const qty = parseInt(e.target.value) || 1
                  setSelectedQuantity(Math.max(1, qty))
                }}
                inputProps={{ min: 1, max: selectedProduct?.quantity || 999 }}
                disabled={!selectedProduct}
                helperText={selectedProduct ? `متوفر: ${selectedProduct.quantity}` : ''}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <Button
                variant="contained"
                fullWidth
                startIcon={<AddIcon />}
                onClick={handleAddProduct}
                disabled={!selectedProduct || selectedQuantity <= 0}
                sx={{ height: '56px' }}
              >
                إضافة منتج
              </Button>
            </Grid>
          </Grid>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            المنتجات المضافة ({formData.items.length})
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'grey.100' }}>
                  <TableCell sx={{ fontWeight: 700 }}>اسم المنتج</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">الكمية</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">السعر</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">الإجمالي</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">الإجراءات</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {formData.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      <Typography variant="body2">
                        لا توجد منتجات مضافة. يرجى إضافة منتج من الأعلى.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  formData.items.map((item, index) => (
                    <TableRow key={`item-${item.product_id}-${index}`}>
                      <TableCell>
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
                      </TableCell>
                      <TableCell align="center">
                        <TextField
                          type="number"
                          size="small"
                          value={item.quantity}
                          onChange={(e) => handleUpdateItem(index, 'quantity', e.target.value)}
                          inputProps={{ min: 1 }}
                          sx={{ width: 80 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <TextField
                          type="number"
                          size="small"
                          value={item.unit_price}
                          onChange={(e) => handleUpdateItem(index, 'unit_price', e.target.value)}
                          inputProps={{ min: 0, step: 0.01 }}
                          sx={{ width: 100 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'primary.main' }}>
                          {item.total_price?.toFixed(2)} ج.م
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
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="الخصم"
              type="number"
              value={formData.discount}
              onChange={(e) => {
                const discount = Math.max(0, parseFloat(e.target.value) || 0)
                setFormData({ ...formData, discount: discount })
              }}
              inputProps={{ min: 0, step: 0.01 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="الضريبة"
              type="number"
              value={formData.tax}
              onChange={(e) => {
                const tax = Math.max(0, parseFloat(e.target.value) || 0)
                setFormData({ ...formData, tax: tax })
              }}
              inputProps={{ min: 0, step: 0.01 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="ما دفعه العميل"
              type="number"
              value={formData.paid_amount}
              onChange={(e) => {
                const paid = Math.max(0, parseFloat(e.target.value) || 0)
                setFormData({ ...formData, paid_amount: Math.min(paid, total) })
              }}
              inputProps={{ min: 0, max: total }}
              helperText={`الإجمالي: ${total.toFixed(2)} ج.م`}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="الباقي"
              type="number"
              value={remaining.toFixed(2)}
              disabled
              sx={{
                '& .MuiInputBase-input': {
                  fontWeight: 600,
                  color: remaining > 0 ? 'error.main' : 'success.main',
                },
              }}
              helperText={remaining > 0 ? 'سيتم إنشاء دين تلقائياً' : 'تم الدفع بالكامل'}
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
            <Grid item xs={6}>
              <Typography variant="body1" sx={{ fontWeight: 600, color: 'success.main' }}>
                المدفوع:
              </Typography>
            </Grid>
            <Grid item xs={6} sx={{ textAlign: 'left' }}>
              <Typography variant="body1" sx={{ fontWeight: 600, color: 'success.main' }}>
                {paid.toFixed(2)} ج.م
              </Typography>
            </Grid>
            {remaining > 0 && (
              <>
                <Grid item xs={6}>
                  <Typography variant="body1" sx={{ fontWeight: 600, color: 'error.main' }}>
                    الباقي:
                  </Typography>
                </Grid>
                <Grid item xs={6} sx={{ textAlign: 'left' }}>
                  <Typography variant="body1" sx={{ fontWeight: 600, color: 'error.main' }}>
                    {remaining.toFixed(2)} ج.م
                  </Typography>
                </Grid>
              </>
            )}
          </Grid>
        </Card>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>إلغاء</Button>
        <Button variant="contained" onClick={handleSave} disabled={formData.items.length === 0}>
          {isDebtPayment ? 'حفظ وإنشاء دين' : 'حفظ الفاتورة'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const InvoicePrint = React.forwardRef(({ invoice }, ref) => {
  if (!invoice) return null

  return (
    <div ref={ref} style={{ padding: '20px', fontFamily: 'Arial' }}>
      <Typography variant="h5" sx={{ mb: 2, textAlign: 'center' }}>
        فاتورة #{invoice.invoice_number}
      </Typography>
      {/* Print content */}
    </div>
  )
})

