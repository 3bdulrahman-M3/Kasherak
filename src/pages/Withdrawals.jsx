import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Box, Card, CardContent, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, MenuItem } from '@mui/material'
import { Add as AddIcon, Delete as DeleteIcon, MoneyOff as WithdrawIcon, Edit as EditIcon, Category as CategoryIcon } from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'
import ConfirmationDialog from '../components/ConfirmationDialog'

export default function Withdrawals() {
  const { branch: defaultBranch } = useAuth()
  const { showSuccess, showError, showWarning } = useNotification()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })
  const [rows, setRows] = useState([])
  const [open, setOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])

  useEffect(() => { load(); loadCategories() }, [selectedBranch])

  const load = async () => {
    try {
      const data = await dbService.getWithdrawals(selectedBranch?.id) || []
      setRows(data)
    } catch (e) {
      console.error('Error loading withdrawals:', e)
      setRows([])
    }
  }
  const loadCategories = async () => {
    try { setCategories(await dbService.getWithdrawalCategories() || []) } catch { setCategories([]) }
  }

  const filtered = rows.filter(r =>
    (r.notes || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>السحوبات</Typography>
          <Typography variant="body2" color="text.secondary">إدارة المصروفات والسحوبات</Typography>
        </motion.div>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <BranchSelector 
            onBranchChange={setSelectedBranch}
            showAll={true}
          />
          <Button variant="outlined" startIcon={<CategoryIcon />} onClick={() => setManageOpen(true)} sx={{ borderRadius: 2 }}>إدارة الفئات</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)} sx={{ borderRadius: 2 }}>إضافة سحب</Button>
        </Box>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField fullWidth placeholder="بحث بالملاحظات" value={search} onChange={e => setSearch(e.target.value)} />
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الفئة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>المبلغ</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الملاحظات</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>التاريخ</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }} align="center">الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filtered.map((r, index) => (
                <TableRow key={r.id} component={motion.tr} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ delay: index * 0.05 }} sx={{ '&:hover': { bgcolor: 'action.hover' }, transition: 'all 0.2s' }}>
                  <TableCell>{r.category}</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'error.main' }}>{Number(r.amount).toFixed(2)} ج.م</TableCell>
                  <TableCell>{r.notes || '-'}</TableCell>
                  <TableCell>{new Date(r.created_at).toLocaleString('ar-EG')}</TableCell>
                  <TableCell align="center">
                    <IconButton size="small" color="error" onClick={() => {
                      setConfirmDialog({
                        open: true,
                        message: 'هل أنت متأكد من حذف هذا السحب؟',
                        onConfirm: async () => {
                          try {
                            await dbService.deleteWithdrawal(r.id)
                            showSuccess('تم حذف السحب بنجاح')
                            load()
                            setConfirmDialog({ open: false, message: '', onConfirm: null })
                          } catch (error) {
                            console.error('Error deleting withdrawal:', error)
                            showError('حدث خطأ أثناء حذف السحب')
                            setConfirmDialog({ open: false, message: '', onConfirm: null })
                          }
                        }
                      })
                    }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </AnimatePresence>
          </TableBody>
        </Table>
      </TableContainer>

      <AddWithdrawalDialog open={open} onClose={() => setOpen(false)} onSave={load} categories={categories} reloadCategories={loadCategories} selectedBranch={selectedBranch} />
      <ManageCategoriesDialog open={manageOpen} onClose={() => setManageOpen(false)} categories={categories} reload={loadCategories} />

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

function ManageCategoriesDialog({ open, onClose, categories, reload }) {
  const { showSuccess, showError, showWarning } = useNotification()
  const [local, setLocal] = useState([])
  const [newName, setNewName] = useState('')
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })
  useEffect(() => { setLocal(categories || []) }, [categories, open])

  const add = async () => {
    const name = newName.trim()
    if (!name) { showWarning('أدخل اسم فئة'); return }
    await dbService.addWithdrawalCategory(name)
    showSuccess('تم إضافة الفئة بنجاح')
    setNewName('')
    reload()
  }
  const update = async (id, name) => {
    const v = String(name || '').trim()
    if (!v) { showWarning('اسم غير صالح'); return }
    await dbService.updateWithdrawalCategory(id, v)
    showSuccess('تم تحديث الفئة بنجاح')
    reload()
  }
  const del = async (id) => {
    setConfirmDialog({
      open: true,
      message: 'هل أنت متأكد من حذف هذه الفئة؟',
      onConfirm: async () => {
        try {
          await dbService.deleteWithdrawalCategory(id)
          showSuccess('تم حذف الفئة بنجاح')
          reload()
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        } catch (error) {
          console.error('Error deleting category:', error)
          showError('حدث خطأ أثناء حذف الفئة')
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        }
      }
    })
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>إدارة فئات السحوبات</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', gap: 1, mt: 1, mb: 2 }}>
          <TextField fullWidth label="اسم الفئة" value={newName} onChange={e => setNewName(e.target.value)} />
          <Button variant="contained" onClick={add}>إضافة</Button>
        </Box>
        {local.map(cat => (
          <Box key={cat.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <TextField fullWidth value={cat.name} onChange={e => setLocal(prev => prev.map(c => c.id === cat.id ? { ...c, name: e.target.value } : c))} />
            <IconButton color="primary" onClick={() => update(cat.id, local.find(c => c.id === cat.id)?.name)} title="حفظ"><EditIcon /></IconButton>
            <IconButton color="error" onClick={() => del(cat.id)} title="حذف"><DeleteIcon /></IconButton>
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إغلاق</Button>
      </DialogActions>
    </Dialog>
  )
}

function AddWithdrawalDialog({ open, onClose, onSave, categories, reloadCategories, selectedBranch }) {
  const { showSuccess, showWarning } = useNotification()
  const [form, setForm] = useState({ category: '', amount: '', notes: '' })
  useEffect(() => {
    if (open) {
      if (!categories || categories.length === 0) reloadCategories()
      setForm(f => ({ ...f, category: categories[0]?.name || '' }))
    }
  }, [open])

  const handleSave = async () => {
    const amount = parseFloat(form.amount)
    if (!form.category || isNaN(amount) || amount <= 0) { showWarning('يرجى إدخال بيانات صحيحة'); return }
    await dbService.addWithdrawal({ category: form.category, amount, notes: form.notes, branch_id: selectedBranch?.id || null })
    showSuccess('تم إضافة السحب بنجاح')
    onSave(); onClose(); setForm({ category: categories[0]?.name || '', amount: '', notes: '' })
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>إضافة سحب</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 1 }}>
          <TextField select fullWidth label="الفئة" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} sx={{ mb: 2 }}>
            {categories.map(c => (
              <MenuItem key={c.id} value={c.name}>{c.name}</MenuItem>
            ))}
          </TextField>
          <TextField fullWidth label="المبلغ" type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} sx={{ mb: 2 }} />
          <TextField fullWidth label="ملاحظات" multiline rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إلغاء</Button>
        <Button variant="contained" onClick={handleSave}>حفظ</Button>
      </DialogActions>
    </Dialog>
  )
}


