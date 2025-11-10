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
  LinearProgress,
} from '@mui/material'
import {
  Add as AddIcon,
  Payment as PaymentIcon,
  Search as SearchIcon,
  AccountBalance as DebtIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'

export default function Debts() {
  const { branch: defaultBranch } = useAuth()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [debts, setDebts] = useState([])
  const [open, setOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [selectedDebt, setSelectedDebt] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])

  useEffect(() => {
    loadDebts()
  }, [selectedBranch])

  const loadDebts = async () => {
    try {
      const allDebts = await dbService.getDebts(selectedBranch?.id) || []
      setDebts(allDebts)
    } catch (error) {
      console.error('Error loading debts:', error)
      setDebts([])
    }
  }

  const handlePayment = (debt) => {
    setSelectedDebt(debt)
    setPaymentOpen(true)
  }

  const filteredDebts = debts.filter(debt =>
    debt.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    debt.customer_phone?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            الديون والمدفوعات
          </Typography>
          <Typography variant="body2" color="text.secondary">
            إدارة الديون والمدفوعات
          </Typography>
        </motion.div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setSelectedDebt(null)
              setOpen(true)
            }}
            sx={{ borderRadius: 2 }}
          >
            إضافة دين
          </Button>
        </motion.div>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="بحث عن دين..."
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
        sx={{ borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}
      >
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>اسم العميل</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>رقم الهاتف</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>المبلغ الإجمالي</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>المدفوع</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>المتبقي</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>التقدم</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الحالة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }} align="center">الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filteredDebts.map((debt, index) => {
                const progress = debt.total_amount ? (debt.paid_amount / debt.total_amount) * 100 : 0
                return (
                  <TableRow
                    key={debt.id}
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
                    <TableCell sx={{ fontWeight: 600, fontSize: '0.95rem' }}>{debt.customer_name}</TableCell>
                    <TableCell sx={{ fontSize: '0.95rem' }}>{debt.customer_phone || '-'}</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.primary', fontSize: '0.95rem' }}>{debt.total_amount?.toFixed(2)} ج.م</TableCell>
                    <TableCell sx={{ color: 'success.main', fontWeight: 600, fontSize: '0.95rem' }}>
                      {debt.paid_amount?.toFixed(2)} ج.م
                    </TableCell>
                    <TableCell sx={{ color: 'error.main', fontWeight: 600, fontSize: '0.95rem' }}>
                      {debt.remaining_amount?.toFixed(2)} ج.م
                    </TableCell>
                    <TableCell>
                      <Box sx={{ minWidth: 110 }}>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(100, Math.max(0, progress))}
                          color={progress >= 100 ? 'success' : 'primary'}
                          sx={{ height: 8, borderRadius: 1 }}
                        />
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={debt.status === 'paid' ? 'مدفوع' : 'غير مدفوع'}
                        color={debt.status === 'paid' ? 'success' : 'warning'}
                        size="small"
                        sx={{ fontWeight: 500 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handlePayment(debt)}
                        disabled={debt.status === 'paid'}
                        title="تسجيل دفعة"
                      >
                        <PaymentIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                )
              })}
            </AnimatePresence>
          </TableBody>
        </Table>
      </TableContainer>

      {filteredDebts.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Card sx={{ mt: 3, textAlign: 'center', py: 4 }}>
            <DebtIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="body2" color="text.secondary">
              لا توجد ديون
            </Typography>
          </Card>
        </motion.div>
      )}

      <DebtDialog
        open={open}
        onClose={() => {
          setOpen(false)
          setSelectedDebt(null)
        }}
        debt={selectedDebt}
        onSave={loadDebts}
      />

      <PaymentDialog
        open={paymentOpen}
        onClose={() => {
          setPaymentOpen(false)
          setSelectedDebt(null)
        }}
        debt={selectedDebt}
        onSave={loadDebts}
      />
    </Box>
  )
}

function DebtDialog({ open, onClose, debt, onSave }) {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    total_amount: 0,
    due_date: '',
    notes: '',
  })

  useEffect(() => {
    if (debt) {
      setFormData({
        customer_name: debt.customer_name || '',
        customer_phone: debt.customer_phone || '',
        total_amount: debt.total_amount || 0,
        due_date: debt.due_date || '',
        notes: debt.notes || '',
      })
    } else {
      setFormData({
        customer_name: '',
        customer_phone: '',
        total_amount: 0,
        due_date: '',
        notes: '',
      })
    }
  }, [debt, open])

  const handleSave = async () => {
    if (!formData.customer_name || formData.total_amount <= 0) {
      showWarning('يرجى ملء جميع الحقول المطلوبة')
      return
    }

    try {
      await dbService.addDebt({ ...formData, branch_id: selectedBranch?.id })
      showSuccess('تم إضافة الدين بنجاح')
      onSave()
      onClose()
    } catch (error) {
      console.error('Error adding debt:', error)
      showError('حدث خطأ أثناء إضافة الدين')
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>إضافة دين جديد</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="اسم العميل *"
              value={formData.customer_name}
              onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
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
            <TextField
              fullWidth
              label="المبلغ الإجمالي *"
              type="number"
              value={formData.total_amount}
              onChange={(e) => setFormData({ ...formData, total_amount: parseFloat(e.target.value) || 0 })}
            />
          </Grid>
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

function PaymentDialog({ open, onClose, debt, onSave }) {
  const [formData, setFormData] = useState({
    amount: 0,
    payment_method: 'cash',
    notes: '',
  })

  useEffect(() => {
    if (debt) {
      setFormData({
        amount: debt.remaining_amount || 0,
        payment_method: 'cash',
        notes: '',
      })
    }
  }, [debt, open])

  const handleSave = async () => {
    if (!debt || formData.amount <= 0) {
      showWarning('يرجى إدخال مبلغ صحيح')
      return
    }

    try {
      await dbService.addPayment(debt.id, formData)
      showSuccess('تم تسجيل الدفعة بنجاح')
      onSave()
      onClose()
    } catch (error) {
      console.error('Error adding payment:', error)
      showError('حدث خطأ أثناء تسجيل الدفعة')
    }
  }

  if (!debt) return null

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>تسجيل دفعة</DialogTitle>
      <DialogContent>
        <Card sx={{ p: 2, mb: 2, bgcolor: 'grey.50' }}>
          <Typography variant="body2" color="text.secondary">
            اسم العميل: {debt.customer_name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            المبلغ الإجمالي: {debt.total_amount?.toFixed(2)} ج.م
          </Typography>
          <Typography variant="body2" color="text.secondary">
            المدفوع: {debt.paid_amount?.toFixed(2)} ج.م
          </Typography>
          <Typography variant="body2" color="error" sx={{ fontWeight: 600 }}>
            المتبقي: {debt.remaining_amount?.toFixed(2)} ج.م
          </Typography>
        </Card>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="المبلغ المدفوع *"
              type="number"
              value={formData.amount}
              onChange={(e) => {
                const amount = parseFloat(e.target.value) || 0
                setFormData({ ...formData, amount: Math.min(amount, debt.remaining_amount) })
              }}
              inputProps={{ max: debt.remaining_amount }}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              select
              label="طريقة الدفع"
              value={formData.payment_method}
              onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
              SelectProps={{ native: true }}
            >
              <option value="cash">نقدي</option>
              <option value="card">بطاقة</option>
              <option value="bank">تحويل بنكي</option>
            </TextField>
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="ملاحظات"
              multiline
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إلغاء</Button>
        <Button variant="contained" onClick={handleSave}>
          حفظ الدفعة
        </Button>
      </DialogActions>
    </Dialog>
  )
}

