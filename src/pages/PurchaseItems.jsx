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
  Grid,
} from '@mui/material'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ShoppingBag as ShoppingBagIcon,
  Search as SearchIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useNotification } from '../context/NotificationContext'
import ConfirmationDialog from '../components/ConfirmationDialog'

export default function PurchaseItems() {
  const { showSuccess, showError, showWarning } = useNotification()
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [editingItem, setEditingItem] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })

  useEffect(() => {
    loadItems()
  }, [])

  const loadItems = async () => {
    try {
      const allItems = await dbService.getPurchaseItems() || []
      setItems(allItems)
    } catch (error) {
      console.error('Error loading purchase items:', error)
      setItems([])
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الصنف؟')) {
      try {
        await dbService.deletePurchaseItem(id)
        loadItems()
      } catch (error) {
        console.error('Error deleting purchase item:', error)
        alert('حدث خطأ أثناء حذف الصنف')
      }
    }
  }

  const filteredItems = items.filter(item =>
    item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            أصناف المشتريات
          </Typography>
          <Typography variant="body2" color="text.secondary">
            إدارة أصناف المنتجات المشتراة
          </Typography>
        </motion.div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditingItem(null)
              setOpen(true)
            }}
            sx={{ borderRadius: 2 }}
          >
            إضافة صنف
          </Button>
        </motion.div>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="بحث عن صنف..."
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
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>اسم الصنف</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الوحدة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الوصف</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }} align="center">الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filteredItems.map((item, index) => (
                <TableRow
                  key={item.id}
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
                  <TableCell sx={{ fontWeight: 600 }}>{item.name}</TableCell>
                  <TableCell>{item.unit || 'قطعة'}</TableCell>
                  <TableCell>{item.description || '-'}</TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => {
                          setEditingItem(item)
                          setOpen(true)
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(item.id)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </AnimatePresence>
          </TableBody>
        </Table>
      </TableContainer>

      {filteredItems.length === 0 && (
        <Card sx={{ mt: 3, textAlign: 'center', py: 4 }}>
          <ShoppingBagIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
          <Typography variant="body2" color="text.secondary">
            لا توجد أصناف مشتريات
          </Typography>
        </Card>
      )}

      <PurchaseItemDialog
        open={open}
        onClose={() => {
          setOpen(false)
          setEditingItem(null)
        }}
        item={editingItem}
        onSave={loadItems}
      />
    </Box>
  )
}

function PurchaseItemDialog({ open, onClose, item, onSave }) {
  const { showSuccess, showError } = useNotification()
  const [formData, setFormData] = useState({
    name: '',
    unit: 'قطعة',
    description: '',
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name || '',
        unit: item.unit || 'قطعة',
        description: item.description || '',
      })
    } else {
      setFormData({
        name: '',
        unit: 'قطعة',
        description: '',
      })
    }
    setErrors({})
  }, [item, open])

  const validate = () => {
    const newErrors = {}
    if (!formData.name.trim()) newErrors.name = 'اسم الصنف مطلوب'
    return newErrors
  }

  const handleSave = async () => {
    const newErrors = validate()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      if (item) {
        await dbService.updatePurchaseItem(item.id, formData)
      } else {
        await dbService.addPurchaseItem(formData)
      }

      showSuccess(item ? 'تم تحديث الصنف بنجاح' : 'تم إضافة الصنف بنجاح')
      onSave()
      onClose()
    } catch (error) {
      console.error('Error saving purchase item:', error)
      showError('حدث خطأ أثناء حفظ الصنف')
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {item ? 'تعديل صنف مشتريات' : 'إضافة صنف مشتريات جديد'}
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="اسم الصنف *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              error={!!errors.name}
              helperText={errors.name}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="الوحدة"
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="مثال: قطعة، كيلو، لتر"
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="الوصف"
              multiline
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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

