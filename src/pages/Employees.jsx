import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Box, Card, CardContent, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton } from '@mui/material'
import { Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon, Payments as SalaryIcon } from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'
import ConfirmationDialog from '../components/ConfirmationDialog'

export default function Employees() {
  const { branch: defaultBranch } = useAuth()
  const { showSuccess, showError, showWarning } = useNotification()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })
  const [rows, setRows] = useState([])
  const [open, setOpen] = useState(false)
  const [salaryOpen, setSalaryOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])

  useEffect(() => { load() }, [selectedBranch])
  const load = async () => {
    try { setRows(await dbService.getEmployees(selectedBranch?.id) || []) } catch { setRows([]) }
  }

  const filtered = rows.filter(e => (e.name || '').toLowerCase().includes(search.toLowerCase()))

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>الموظفون والمرتبات</Typography>
          <Typography variant="body2" color="text.secondary">إدارة بيانات الموظفين وسداد المرتبات</Typography>
        </motion.div>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <BranchSelector 
            onBranchChange={setSelectedBranch}
            showAll={true}
          />
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setSelected(null); setOpen(true) }} sx={{ borderRadius: 2 }}>إضافة موظف</Button>
          </motion.div>
        </Box>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField fullWidth placeholder="بحث بالاسم" value={search} onChange={e => setSearch(e.target.value)} />
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الاسم</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الدور</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الراتب</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الهاتف</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }} align="center">الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filtered.map((e, index) => (
                <TableRow key={e.id} component={motion.tr} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ delay: index * 0.05 }} sx={{ '&:hover': { bgcolor: 'action.hover' }, transition: 'all 0.2s' }}>
                  <TableCell sx={{ fontWeight: 600 }}>{e.name}</TableCell>
                  <TableCell>{e.role || '-'}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{Number(e.salary || 0).toFixed(2)} ج.م</TableCell>
                  <TableCell>{e.phone || '-'}</TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => { setSelected(e); setOpen(true) }}><EditIcon fontSize="small" /></IconButton>
                    <IconButton size="small" color="primary" onClick={() => { setSelected(e); setSalaryOpen(true) }} title="دفع راتب"><SalaryIcon fontSize="small" /></IconButton>
                    <IconButton size="small" color="error" onClick={async () => { if (window.confirm('حذف الموظف؟')) { await dbService.deleteEmployee(e.id); load() } }}><DeleteIcon fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </AnimatePresence>
          </TableBody>
        </Table>
      </TableContainer>

      <EmployeeDialog open={open} onClose={() => setOpen(false)} employee={selected} onSave={load} selectedBranch={selectedBranch} />
      <SalaryDialog open={salaryOpen} onClose={() => setSalaryOpen(false)} employee={selected} onSave={load} />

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

function EmployeeDialog({ open, onClose, employee, onSave, selectedBranch }) {
  const { showSuccess, showWarning } = useNotification()
  const [form, setForm] = useState({ name: '', phone: '', role: '', salary: '' })
  useEffect(() => {
    if (employee) setForm({ name: employee.name || '', phone: employee.phone || '', role: employee.role || '', salary: employee.salary || '' })
    else setForm({ name: '', phone: '', role: '', salary: '' })
  }, [employee, open])

  const handleSave = async () => {
    const payload = { ...form, salary: parseFloat(form.salary) || 0 }
    if (!payload.name) { showWarning('أدخل الاسم'); return }
    if (employee) {
      await dbService.updateEmployee(employee.id, payload)
      showSuccess('تم تحديث الموظف بنجاح')
    } else {
      await dbService.addEmployee({ ...payload, branch_id: selectedBranch?.id })
      showSuccess('تم إضافة الموظف بنجاح')
    }
    onSave(); onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{employee ? 'تعديل موظف' : 'إضافة موظف'}</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 1 }}>
          <TextField fullWidth label="الاسم" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} sx={{ mb: 2 }} />
          <TextField fullWidth label="الهاتف" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} sx={{ mb: 2 }} />
          <TextField fullWidth label="الدور" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} sx={{ mb: 2 }} />
          <TextField fullWidth label="الراتب" type="number" value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إلغاء</Button>
        <Button variant="contained" onClick={handleSave}>حفظ</Button>
      </DialogActions>
    </Dialog>
  )
}

function SalaryDialog({ open, onClose, employee, onSave }) {
  const { showSuccess, showWarning } = useNotification()
  const [form, setForm] = useState({ amount: '', notes: '' })
  const handleSave = async () => {
    if (!employee) return
    const amount = parseFloat(form.amount)
    if (isNaN(amount) || amount <= 0) { showWarning('أدخل مبلغ صحيح'); return }
    await dbService.addSalary({ employee_id: employee.id, amount, notes: form.notes })
    showSuccess('تم تسجيل الراتب بنجاح')
    onSave(); onClose(); setForm({ amount: '', notes: '' })
  }
  if (!employee) return null
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>دفع راتب - {employee.name}</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 1 }}>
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


