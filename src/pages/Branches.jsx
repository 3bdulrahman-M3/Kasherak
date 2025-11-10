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
  Switch,
  FormControlLabel,
} from '@mui/material'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Store as StoreIcon,
  Search as SearchIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useNotification } from '../context/NotificationContext'
import ConfirmationDialog from '../components/ConfirmationDialog'

export default function Branches() {
  const { showSuccess, showError } = useNotification()
  const [branches, setBranches] = useState([])
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [editingBranch, setEditingBranch] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })

  useEffect(() => {
    loadBranches()
  }, [])

  const loadBranches = async () => {
    try {
      const allBranches = await dbService.getAllBranches() || []
      setBranches(allBranches)
    } catch (error) {
      console.error('Error loading branches:', error)
      setBranches([])
    }
  }

  const handleDelete = async (id) => {
    setConfirmDialog({
      open: true,
      message: 'هل أنت متأكد من حذف هذا الفرع؟',
      onConfirm: async () => {
        try {
          await dbService.deleteBranch(id)
          showSuccess('تم حذف الفرع بنجاح')
          loadBranches()
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        } catch (error) {
          console.error('Error deleting branch:', error)
          showError('حدث خطأ أثناء حذف الفرع')
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        }
      }
    })
  }

  const filteredBranches = branches.filter(branch =>
    branch.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    branch.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    branch.phone?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            الفروع
          </Typography>
          <Typography variant="body2" color="text.secondary">
            إدارة فروع المتجر
          </Typography>
        </motion.div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditingBranch(null)
              setOpen(true)
            }}
            sx={{ borderRadius: 2 }}
          >
            إضافة فرع
          </Button>
        </motion.div>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="بحث عن فرع..."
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
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>اسم الفرع</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>العنوان</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الهاتف</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الحالة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }} align="center">الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filteredBranches.map((branch, index) => (
                <TableRow
                  key={branch.id}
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
                  <TableCell sx={{ fontWeight: 600 }}>{branch.name}</TableCell>
                  <TableCell>{branch.address || '-'}</TableCell>
                  <TableCell>{branch.phone || '-'}</TableCell>
                  <TableCell>
                    <Chip
                      label={branch.is_active ? 'نشط' : 'معطل'}
                      color={branch.is_active ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => {
                          setEditingBranch(branch)
                          setOpen(true)
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(branch.id)}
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

      {filteredBranches.length === 0 && (
        <Card sx={{ mt: 3, textAlign: 'center', py: 4 }}>
          <StoreIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
          <Typography variant="body2" color="text.secondary">
            لا توجد فروع
          </Typography>
        </Card>
      )}

      <BranchDialog
        open={open}
        onClose={() => {
          setOpen(false)
          setEditingBranch(null)
        }}
        branch={editingBranch}
        onSave={loadBranches}
      />
    </Box>
  )
}

function BranchDialog({ open, onClose, branch, onSave }) {
  const { showSuccess, showError } = useNotification()
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    notes: '',
    is_active: true,
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (branch) {
      setFormData({
        name: branch.name || '',
        address: branch.address || '',
        phone: branch.phone || '',
        notes: branch.notes || '',
        is_active: branch.is_active !== undefined ? (branch.is_active === 1 || branch.is_active === true) : true,
      })
    } else {
      setFormData({
        name: '',
        address: '',
        phone: '',
        notes: '',
        is_active: true,
      })
    }
    setErrors({})
  }, [branch, open])

  const validate = () => {
    const newErrors = {}
    if (!formData.name.trim()) newErrors.name = 'اسم الفرع مطلوب'
    return newErrors
  }

  const handleSave = async () => {
    const newErrors = validate()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      if (branch) {
        await dbService.updateBranch(branch.id, formData)
      } else {
        await dbService.addBranch(formData)
      }

      showSuccess(branch ? 'تم تحديث الفرع بنجاح' : 'تم إضافة الفرع بنجاح')
      onSave()
      onClose()
    } catch (error) {
      console.error('Error saving branch:', error)
      showError('حدث خطأ أثناء حفظ الفرع')
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {branch ? 'تعديل فرع' : 'إضافة فرع جديد'}
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="اسم الفرع *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              error={!!errors.name}
              helperText={errors.name}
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
              label="رقم الهاتف"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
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
          <Grid item xs={12}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                />
              }
              label="الفرع نشط"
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

