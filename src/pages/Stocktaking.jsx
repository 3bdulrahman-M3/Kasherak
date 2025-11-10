import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  IconButton,
  Chip,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  LinearProgress,
} from '@mui/material'
import {
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Edit as EditIcon,
  Search as SearchIcon,
  Assignment as StocktakingIcon,
  Save as SaveIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'

export default function Stocktaking() {
  const { branch: defaultBranch } = useAuth()
  const { showSuccess, showError } = useNotification()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [products, setProducts] = useState([])
  const [auditData, setAuditData] = useState({})
  const [searchTerm, setSearchTerm] = useState('')
  const [open, setOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [saved, setSaved] = useState(false)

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
      if (selectedBranch?.id) {
        // فلترة صارمة: فقط منتجات هذا الفرع المحدد
        allProducts = allProducts.filter(p => p.branch_id === selectedBranch.id)
      }
      
      // Deduplication: استخدام composite key (id + branch_id) لضمان التفرد
      const finalProducts = []
      const seenCompositeKeys = new Set()
      allProducts.forEach(product => {
        // مفتاح فريد يجمع ID و branch_id
        const compositeKey = `${product.id}-${product.branch_id || 'null'}`
        if (!seenCompositeKeys.has(compositeKey)) {
          seenCompositeKeys.add(compositeKey)
          finalProducts.push(product)
        }
      })
      
      setProducts(finalProducts)
      
      // Initialize audit data with current quantities
      // Use composite key for audit data to handle cases where same ID exists with different branch_id
      const initialAudit = {}
      finalProducts.forEach((product, index) => {
        const auditKey = `${product.id}-${product.branch_id || 'null'}`
        initialAudit[auditKey] = {
          productId: product.id,
          recorded: product.quantity || 0,
          actual: product.quantity || 0,
          difference: 0,
        }
      })
      setAuditData(initialAudit)
    } catch (error) {
      console.error('Error loading products:', error)
      setProducts([])
      setAuditData({})
    }
  }

  const handleActualChange = (productId, value) => {
    const product = products.find(p => p.id === productId)
    if (!product) return
    
    const recorded = product?.quantity || 0
    const actual = parseInt(value) || 0
    const difference = actual - recorded
    
    // Use composite key for audit data
    const auditKey = `${productId}-${product.branch_id || 'null'}`

    setAuditData({
      ...auditData,
      [auditKey]: {
        productId: productId,
        recorded,
        actual,
        difference,
      },
    })
  }

  const handleSaveAudit = async () => {
    try {
      // Update product quantities based on audit
      const updatePromises = products.map(async product => {
        // Try composite key first, then fall back to product ID
        const auditKey = `${product.id}-${product.branch_id || 'null'}`
        const audit = auditData[auditKey] || auditData[product.id]
        if (audit && audit.actual !== audit.recorded) {
          await dbService.updateProduct(product.id, {
            quantity: audit.actual,
          })
        }
      })
      
      await Promise.all(updatePromises)

      setSaved(true)
      showSuccess('تم حفظ نتائج الجرد بنجاح')
      setTimeout(() => {
        setSaved(false)
        loadProducts()
      }, 2000)
    } catch (error) {
      console.error('Error saving audit:', error)
      showError('حدث خطأ أثناء حفظ نتائج الجرد')
    }
  }

  const handleEditProduct = (product) => {
    setSelectedProduct(product)
    setOpen(true)
  }

  // Filter and ensure uniqueness
  const filteredProducts = useMemo(() => {
    const filtered = products.filter(product =>
      product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    
    // Final deduplication pass - remove any duplicates by ID
    const seenIds = new Set()
    const unique = []
    
    filtered.forEach((product, index) => {
      // Skip if we've already seen this product ID
      if (product.id && seenIds.has(product.id)) {
        return // Skip duplicate
      }
      
      if (product.id) {
        seenIds.add(product.id)
      }
      // Add index to product for unique key generation
      unique.push({ ...product, _renderIndex: index })
    })
    
    return unique
  }, [products, searchTerm])

  const totalDifferences = Object.values(auditData).reduce((sum, audit) => {
    return sum + Math.abs(audit.difference || 0)
  }, 0)

  const productsWithDifferences = Object.values(auditData).filter(
    audit => audit.difference !== 0
  ).length

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            جرد المخزون
          </Typography>
          <Typography variant="body2" color="text.secondary">
            التحقق من المخزون الفعلي مقابل المخزون المسجل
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
              startIcon={<SaveIcon />}
              onClick={handleSaveAudit}
              disabled={productsWithDifferences === 0}
              sx={{ borderRadius: 2 }}
            >
              حفظ نتائج الجرد
            </Button>
          </motion.div>
        </Box>
      </Box>

      {saved && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Alert severity="success" sx={{ mb: 3 }}>
            تم حفظ نتائج الجرد بنجاح!
          </Alert>
        </motion.div>
      )}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card sx={{ bgcolor: 'primary.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {products.length}
                </Typography>
                <Typography variant="body2">إجمالي المنتجات</Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        <Grid item xs={12} sm={4}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card sx={{ bgcolor: productsWithDifferences > 0 ? 'warning.main' : 'success.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {productsWithDifferences}
                </Typography>
                <Typography variant="body2">منتجات تحتاج تصحيح</Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        <Grid item xs={12} sm={4}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card sx={{ bgcolor: 'secondary.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {totalDifferences}
                </Typography>
                <Typography variant="body2">إجمالي الفروقات</Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>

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

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>اسم المنتج</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الباركود</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>المخزون المسجل</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>المخزون الفعلي</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الفرق</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الحالة</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <AnimatePresence>
              {filteredProducts.map((product, index) => {
                // Use composite key for audit data lookup
                const auditKey = `${product.id}-${product.branch_id || 'null'}`
                const audit = auditData[auditKey] || auditData[product.id] || {
                  recorded: product.quantity || 0,
                  actual: product.quantity || 0,
                  difference: 0,
                }
                const hasDifference = audit.difference !== 0
                
                // Create a truly unique key - MUST include index to guarantee uniqueness
                // Even if products have duplicate IDs, the index ensures uniqueness
                const uniqueKey = `stocktaking-row-${index}-id-${product.id || 'no-id'}-branch-${product.branch_id || 'no-branch'}`

                return (
                  <TableRow
                    key={uniqueKey}
                    component={motion.tr}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                    sx={{
                      bgcolor: hasDifference ? 'warning.50' : 'transparent',
                      '&:hover': { bgcolor: hasDifference ? 'warning.100' : 'action.hover' },
                      transition: 'all 0.2s',
                    }}
                  >
                      <TableCell sx={{ fontWeight: 600 }}>{product.name}</TableCell>
                      <TableCell>{product.barcode || '-'}</TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {audit.recorded} {product.unit || 'قطعة'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="number"
                          size="small"
                          value={audit.actual}
                          onChange={(e) => handleActualChange(product.id, e.target.value)}
                          sx={{ width: 100 }}
                          inputProps={{ min: 0 }}
                        />
                      </TableCell>
                      <TableCell>
                        {hasDifference ? (
                          <Chip
                            label={`${audit.difference > 0 ? '+' : ''}${audit.difference}`}
                            color={audit.difference > 0 ? 'success' : 'error'}
                            size="small"
                            icon={audit.difference > 0 ? <CheckCircleIcon /> : <ErrorIcon />}
                          />
                        ) : (
                          <Chip label="متطابق" color="default" size="small" />
                        )}
                      </TableCell>
                      <TableCell>
                        {hasDifference ? (
                          <Chip
                            label="يحتاج تصحيح"
                            color="warning"
                            size="small"
                          />
                        ) : (
                          <Chip
                            label="متطابق"
                            color="success"
                            size="small"
                            icon={<CheckCircleIcon />}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={() => handleEditProduct(product)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                )
              })}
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
            <StocktakingIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="body2" color="text.secondary">
              لا توجد منتجات
            </Typography>
          </Card>
        </motion.div>
      )}

      <EditProductDialog
        open={open}
        onClose={() => {
          setOpen(false)
          setSelectedProduct(null)
        }}
        product={selectedProduct}
        onSave={loadProducts}
      />
    </Box>
  )
}

function EditProductDialog({ open, onClose, product, onSave }) {
  const { showSuccess, showError } = useNotification()
  const [formData, setFormData] = useState({
    quantity: 0,
  })

  useEffect(() => {
    if (product) {
      setFormData({
        quantity: product.quantity || 0,
      })
    }
  }, [product, open])

  const handleSave = async () => {
    if (product) {
      try {
        await dbService.updateProduct(product.id, { quantity: formData.quantity })
        showSuccess('تم تحديث المنتج بنجاح')
        onSave()
        onClose()
      } catch (error) {
        console.error('Error updating product:', error)
        showError('حدث خطأ أثناء تحديث المنتج')
      }
    }
  }

  if (!product) return null

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>تعديل كمية المنتج</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {product.name}
          </Typography>
          <TextField
            fullWidth
            label="الكمية الجديدة"
            type="number"
            value={formData.quantity}
            onChange={(e) => setFormData({ quantity: parseInt(e.target.value) || 0 })}
            inputProps={{ min: 0 }}
          />
        </Box>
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

