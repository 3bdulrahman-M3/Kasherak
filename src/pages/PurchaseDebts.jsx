import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid,
} from '@mui/material'
import { Payment as PaymentIcon } from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'

export default function PurchaseDebts() {
  const { branch: defaultBranch } = useAuth()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [rows, setRows] = useState([])
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false)
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [paymentAmount, setPaymentAmount] = useState('')

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])
  
  useEffect(() => { 
    load()
    
    // Reload when window regains focus
    const handleFocus = () => {
      load()
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [selectedBranch])
  
  const load = async () => {
    try { setRows(await dbService.getPurchaseDebts(selectedBranch?.id) || []) } catch { setRows([]) }
  }
  
  const handleOpenPaymentDialog = (invoice) => {
    setSelectedInvoice(invoice)
    setPaymentAmount('')
    setPaymentDialogOpen(true)
  }
  
  const handleSavePayment = async () => {
    if (!selectedInvoice || !paymentAmount || parseFloat(paymentAmount) <= 0) {
      showWarning('يرجى إدخال مبلغ صحيح')
      return
    }
    
    const amount = parseFloat(paymentAmount)
    const remaining = parseFloat(selectedInvoice.remaining_amount || 0)
    
    if (amount > remaining) {
      showWarning(`المبلغ المدخل (${amount.toFixed(2)}) أكبر من المتبقي (${remaining.toFixed(2)})`)
      return
    }
    
    try {
      await dbService.updatePurchaseInvoicePayment(selectedInvoice.id, amount)
      showSuccess('تم حفظ الدفعة بنجاح')
      setPaymentDialogOpen(false)
      setSelectedInvoice(null)
      setPaymentAmount('')
      load() // Reload to refresh the list
    } catch (error) {
      console.error('Error saving payment:', error)
      showError('حدث خطأ أثناء حفظ الدفعة')
    }
  }
  
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>أجل الموردين</Typography>
          <Typography variant="body2" color="text.secondary">فواتير الشراء غير المسددة بالكامل</Typography>
        </motion.div>
        <BranchSelector 
          onBranchChange={setSelectedBranch}
          showAll={true}
        />
      </Box>

      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>رقم الفاتورة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>المورد</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الإجمالي</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>المدفوع</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>المتبقي</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>التاريخ</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }} align="center">الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {rows.map((r, index) => (
                <TableRow key={r.id} component={motion.tr} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ delay: index * 0.05 }}>
                  <TableCell>{r.invoice_number}</TableCell>
                  <TableCell>{r.supplier_name || '-'}</TableCell>
                  <TableCell>{Number(r.final_amount || 0).toFixed(2)} ج.م</TableCell>
                  <TableCell>{Number(r.paid_amount || 0).toFixed(2)} ج.م</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'error.main' }}>{Number(r.remaining_amount || 0).toFixed(2)} ج.م</TableCell>
                  <TableCell>{new Date(r.created_at).toLocaleDateString('ar-EG')}</TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleOpenPaymentDialog(r)}
                      title="تسجيل دفعة"
                    >
                      <PaymentIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </AnimatePresence>
          </TableBody>
        </Table>
      </TableContainer>
      
      {rows.length === 0 && (
        <Card sx={{ mt: 3, textAlign: 'center', py: 4 }}>
          <Typography variant="body2" color="text.secondary">
            لا توجد فواتير بأجل مستحق
          </Typography>
        </Card>
      )}

      <Dialog open={paymentDialogOpen} onClose={() => setPaymentDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>تسجيل دفعة</DialogTitle>
        <DialogContent>
          {selectedInvoice && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <Typography variant="body2" color="text.secondary">
                  رقم الفاتورة: {selectedInvoice.invoice_number}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  المورد: {selectedInvoice.supplier_name || '-'}
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="body2">
                  الإجمالي: <strong>{Number(selectedInvoice.final_amount || 0).toFixed(2)} ج.م</strong>
                </Typography>
                <Typography variant="body2">
                  المدفوع: <strong>{Number(selectedInvoice.paid_amount || 0).toFixed(2)} ج.م</strong>
                </Typography>
                <Typography variant="body2" sx={{ color: 'error.main' }}>
                  المتبقي: <strong>{Number(selectedInvoice.remaining_amount || 0).toFixed(2)} ج.م</strong>
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="المبلغ المدفوع"
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  inputProps={{ min: 0, max: Number(selectedInvoice.remaining_amount || 0), step: 0.01 }}
                  helperText={`الحد الأقصى: ${Number(selectedInvoice.remaining_amount || 0).toFixed(2)} ج.م`}
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPaymentDialogOpen(false)}>إلغاء</Button>
          <Button variant="contained" onClick={handleSavePayment}>
            حفظ الدفعة
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}


