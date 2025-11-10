import React, { useState, useEffect } from 'react'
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
} from '@mui/material'
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Visibility as VisibilityIcon,
  Search as SearchIcon,
  Business as BusinessIcon,
  ShoppingCart as ShoppingCartIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useNotification } from '../context/NotificationContext'
import ConfirmationDialog from '../components/ConfirmationDialog'

export default function Suppliers() {
  const { showSuccess, showError } = useNotification()
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })
  const [suppliers, setSuppliers] = useState([])
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [editingSupplier, setEditingSupplier] = useState(null)
  const [viewOpen, setViewOpen] = useState(false)
  const [viewSupplier, setViewSupplier] = useState(null)
  const [viewInvoices, setViewInvoices] = useState([])

  useEffect(() => {
    loadSuppliers()
  }, []) // تحميل الموردين مرة واحدة - مشتركة بين جميع الفروع

  const loadSuppliers = async () => {
    try {
      // تحميل جميع الموردين بغض النظر عن الفرع (مشتركة)
      const allSuppliers = await dbService.getSuppliers(null) || []
      
      // Load total purchases for each supplier
      const suppliersWithTotals = await Promise.all(
        allSuppliers.map(async (supplier) => {
          try {
            const totalPurchases = await dbService.getSupplierTotalPurchases(supplier.id)
            let numericTotal = 0
            
            if (typeof totalPurchases === 'number' && !isNaN(totalPurchases)) {
              numericTotal = totalPurchases
            } else if (totalPurchases != null) {
              numericTotal = parseFloat(totalPurchases)
              if (isNaN(numericTotal)) {
                numericTotal = 0
              }
            }
            
            return {
              ...supplier,
              totalPurchases: numericTotal
            }
          } catch (error) {
            console.error(`Error loading total purchases for supplier ${supplier.id}:`, error)
            return {
              ...supplier,
              totalPurchases: 0
            }
          }
        })
      )
      
      setSuppliers(suppliersWithTotals)
    } catch (error) {
      console.error('Error loading suppliers:', error)
      setSuppliers([])
    }
  }

  const handleDelete = async (id) => {
    setConfirmDialog({
      open: true,
      message: 'هل أنت متأكد من حذف هذا المورد؟',
      onConfirm: async () => {
        try {
          await dbService.deleteSupplier(id)
          showSuccess('تم حذف المورد بنجاح')
          loadSuppliers()
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        } catch (error) {
          console.error('Error deleting supplier:', error)
          showError('حدث خطأ أثناء حذف المورد')
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        }
      }
    })
  }

  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            الموردين
          </Typography>
          <Typography variant="body2" color="text.secondary">
            إدارة الموردين والمتعاملين
          </Typography>
        </motion.div>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {/* الموردين مشتركة بين جميع الفروع - لا حاجة لاختيار فرع */}
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setEditingSupplier(null)
                setOpen(true)
              }}
              sx={{ borderRadius: 2 }}
            >
              إضافة مورد
            </Button>
          </motion.div>
        </Box>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="بحث عن مورد..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
            }}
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
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>اسم المورد</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>رقم الهاتف</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>البريد الإلكتروني</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>العنوان</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>إجمالي الشراء</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }} align="center">الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filteredSuppliers.map((supplier, index) => {
                const totalPurchases = supplier.totalPurchases ?? 0
                const numericTotal = typeof totalPurchases === 'number' && !isNaN(totalPurchases) 
                  ? totalPurchases 
                  : parseFloat(totalPurchases) || 0
                return (
                  <TableRow
                    key={supplier.id}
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
                    <TableCell sx={{ fontWeight: 600, fontSize: '0.95rem' }}>{supplier.name}</TableCell>
                    <TableCell sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>{supplier.phone || '-'}</TableCell>
                    <TableCell sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>{supplier.email || '-'}</TableCell>
                    <TableCell sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>{supplier.address || '-'}</TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>
                        {numericTotal.toFixed(2)} ج.م
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={async () => {
                            setViewSupplier(supplier)
                            try {
                              const invoices = await dbService.getSupplierPurchaseInvoices(supplier.id) || []
                              setViewInvoices(invoices)
                              setViewOpen(true)
                            } catch (e) { console.error(e) }
                          }}
                          title="عرض فواتير المورد"
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => {
                            setEditingSupplier(supplier)
                            setOpen(true)
                          }}
                          sx={{
                            '&:hover': {
                              bgcolor: 'primary.light',
                              color: 'white',
                            },
                          }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(supplier.id)}
                          sx={{
                            '&:hover': {
                              bgcolor: 'error.light',
                              color: 'white',
                            },
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                )
              })}
            </AnimatePresence>
          </TableBody>
        </Table>
      </TableContainer>

      {filteredSuppliers.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Card sx={{ mt: 3, textAlign: 'center', py: 4 }}>
            <BusinessIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="body2" color="text.secondary">
              لا يوجد موردين
            </Typography>
          </Card>
        </motion.div>
      )}

      <SupplierDialog
        open={open}
        onClose={() => {
          setOpen(false)
          setEditingSupplier(null)
        }}
        supplier={editingSupplier}
        onSave={loadSuppliers}
      />

      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>فواتير المورد - {viewSupplier?.name}</DialogTitle>
        <DialogContent>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>رقم الفاتورة</TableCell>
                  <TableCell>الإجمالي</TableCell>
                  <TableCell>المدفوع</TableCell>
                  <TableCell>الباقي</TableCell>
                  <TableCell>التاريخ</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {viewInvoices.map(inv => (
                  <TableRow key={inv.id}>
                    <TableCell>{inv.invoice_number}</TableCell>
                    <TableCell>{Number(inv.final_amount || 0).toFixed(2)} ج.م</TableCell>
                    <TableCell>{Number(inv.paid_amount || 0).toFixed(2)} ج.م</TableCell>
                    <TableCell>{Number(inv.remaining_amount || 0).toFixed(2)} ج.م</TableCell>
                    <TableCell>{new Date(inv.created_at).toLocaleDateString('ar-EG')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewOpen(false)}>إغلاق</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

function SupplierDialog({ open, onClose, supplier, onSave }) {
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

    if (supplier) {
      await dbService.updateSupplier(supplier.id, formData)
    } else {
      // إضافة مورد جديد بدون ربطه بفرع محدد (مشترك بين جميع الفروع)
      await dbService.addSupplier({ ...formData, branch_id: null })
    }

    onSave()
    onClose()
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
          حفظ
        </Button>
      </DialogActions>
    </Dialog>
  )
}

