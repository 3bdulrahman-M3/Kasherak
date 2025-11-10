import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Box,
  Card,
  CardContent,
  Typography,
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
} from '@mui/material'
import {
  Delete as DeleteIcon,
  Search as SearchIcon,
  Inventory2 as InventoryIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'
import ConfirmationDialog from '../components/ConfirmationDialog'

export default function Inventory() {
  const [products, setProducts] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const { branch: defaultBranch } = useAuth()
  const { showSuccess, showError } = useNotification()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [confirmDialog, setConfirmDialog] = useState({ open: false, message: '', onConfirm: null })

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])

  useEffect(() => {
    loadProducts()
  }, [selectedBranch])

  const loadProducts = async () => {
    try {
      let allProducts = await dbService.getProducts(selectedBranch?.id) || []
      
      // إذا كان هناك فرع محدد، فلنعرض فقط منتجات هذا الفرع
      // وإذا لم يكن هناك فرع محدد (عرض جميع الفروع)، فلنعرض جميع المنتجات مع branch_id
      if (selectedBranch?.id) {
        // فلترة صارمة: فقط منتجات هذا الفرع المحدد
        allProducts = allProducts.filter(p => p.branch_id === selectedBranch.id)
      }
      
      // Deduplicate products by creating a composite key (id + branch_id)
      const uniqueProducts = []
      const seenKeys = new Set()
      allProducts.forEach(product => {
        // Create a unique key combining ID and branch_id
        const uniqueKey = `${product.id || 'no-id'}-${product.branch_id || 'no-branch'}`
        if (!seenKeys.has(uniqueKey)) {
          seenKeys.add(uniqueKey)
          uniqueProducts.push(product)
        }
      })
      setProducts(uniqueProducts)
    } catch (error) {
      console.error('Error loading products:', error)
      setProducts([])
    }
  }

  const handleDelete = async (id) => {
    setConfirmDialog({
      open: true,
      message: 'هل أنت متأكد من حذف هذا المنتج؟',
      onConfirm: async () => {
        try {
          await dbService.deleteProduct(id)
          showSuccess('تم حذف المنتج بنجاح')
          loadProducts()
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        } catch (error) {
          console.error('Error deleting product:', error)
          showError('حدث خطأ أثناء حذف المنتج')
          setConfirmDialog({ open: false, message: '', onConfirm: null })
        }
      }
    })
  }

  // Filter and deduplicate products
  // Use useMemo to avoid recalculating on every render
  const filteredProducts = useMemo(() => {
    const filtered = products.filter(product =>
      product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    
    // Deduplicate by creating a unique identifier for each product
    // Use a Map to track seen products by composite key
    const seen = new Map()
    const unique = []
    
    filtered.forEach((product, index) => {
      // Create a composite key: id + branch_id + name + barcode
      // This ensures uniqueness even if IDs are duplicated
      const key = `${product.id || `temp-${index}`}-${product.branch_id || 'null'}-${product.name || ''}-${product.barcode || ''}`
      
      if (!seen.has(key)) {
        seen.set(key, true)
        unique.push(product)
      }
    })
    
    return unique
  }, [products, searchTerm])

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            المخزون
          </Typography>
          <Typography variant="body2" color="text.secondary">
            إدارة المنتجات والمخزون - يمكنك إضافة المنتجات من فواتير الشراء
          </Typography>
        </motion.div>
        <BranchSelector 
          onBranchChange={setSelectedBranch}
          showAll={true}
        />
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="بحث عن منتج..."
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
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>اسم المنتج</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الباركود</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>السعر</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الكمية</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الوحدة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }}>الحالة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem' }} align="center">حذف</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filteredProducts.map((product, index) => (
                <TableRow
                  key={`product-${product.id}-${product.branch_id || 'all'}-${product.name || ''}-${product.barcode || ''}-${index}`}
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
                  <TableCell sx={{ fontWeight: 600, fontSize: '0.95rem' }}>{product.name}</TableCell>
                  <TableCell sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>{product.barcode || '-'}</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'primary.main', fontSize: '0.95rem' }}>
                    {product.price?.toFixed(2)} ج.م
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={product.quantity || 0}
                      color={product.quantity > 0 ? 'success' : 'error'}
                      size="small"
                      sx={{ fontWeight: 600 }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>{product.unit || 'قطعة'}</TableCell>
                  <TableCell>
                    <Chip
                      label={product.quantity > 0 ? 'متوفر' : 'نفذ المخزون'}
                      color={product.quantity > 0 ? 'success' : 'error'}
                      size="small"
                      sx={{ fontWeight: 500 }}
                    />
                  </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(product.id)}
                        sx={{
                          '&:hover': {
                            bgcolor: 'error.light',
                            color: 'white',
                          },
                        }}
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

      {filteredProducts.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Card sx={{ mt: 3, textAlign: 'center', py: 4 }}>
            <InventoryIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="body2" color="text.secondary">
              لا توجد منتجات
            </Typography>
          </Card>
        </motion.div>
      )}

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

