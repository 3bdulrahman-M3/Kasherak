import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Avatar,
  IconButton,
  Button,
} from '@mui/material'
import {
  Receipt as ReceiptIcon,
  Inventory2 as InventoryIcon,
  AccountBalance as DebtIcon,
  TrendingUp as TrendingUpIcon,
  Refresh,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import BranchSelector from '../components/BranchSelector'

const StatCard = ({ icon, title, value, color, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.5 }}
    whileHover={{ y: -5, transition: { duration: 0.2 } }}
  >
    <Card
      sx={{
        height: '100%',
        background: `linear-gradient(135deg, ${color}15 0%, ${color}05 100%)`,
        border: `1px solid ${color}30`,
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          right: 0,
          width: '100px',
          height: '100px',
          background: `radial-gradient(circle, ${color}20 0%, transparent 70%)`,
          borderRadius: '50%',
          transform: 'translate(30%, -30%)',
        },
      }}
    >
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Avatar
            sx={{
              bgcolor: color,
              width: 56,
              height: 56,
            }}
          >
            {icon}
          </Avatar>
          <IconButton size="small" sx={{ color: color }}>
            <TrendingUpIcon />
          </IconButton>
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5, color: color }}>
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {title}
        </Typography>
      </CardContent>
    </Card>
  </motion.div>
)

export default function Dashboard() {
  const { branch: defaultBranch } = useAuth()
  const { showSuccess, showError, showWarning, showInfo } = useNotification()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [stats, setStats] = useState({
    totalInvoices: 0,
    totalProducts: 0,
    totalDebts: 0,
    totalSales: 0,
  })

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])

  const loadStats = async () => {
    try {
      const invoices = await dbService.getInvoices(selectedBranch?.id) || []
      const products = await dbService.getProducts(selectedBranch?.id) || []
      const debts = await dbService.getDebts(selectedBranch?.id) || []

      const totalSales = invoices.reduce((sum, inv) => sum + (inv.final_amount || 0), 0)
      const totalDebts = debts.reduce((sum, debt) => sum + (debt.remaining_amount || 0), 0)

      setStats({
        totalInvoices: invoices.length,
        totalProducts: products.length,
        totalDebts: totalDebts.toFixed(2),
        totalSales: totalSales.toFixed(2),
      })
    } catch (error) {
      console.error('Error loading stats:', error)
      setStats({
        totalInvoices: 0,
        totalProducts: 0,
        totalDebts: '0.00',
        totalSales: '0.00',
      })
    }
  }

  useEffect(() => {
    loadStats()
  }, [selectedBranch])

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            لوحة التحكم
          </Typography>
          <Typography variant="body2" color="text.secondary">
            نظرة عامة على النظام
          </Typography>
        </motion.div>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <BranchSelector 
            onBranchChange={setSelectedBranch}
            showAll={true}
          />
          <motion.div
            whileHover={{ rotate: 180 }}
            transition={{ duration: 0.5 }}
          >
            <IconButton
              onClick={loadStats}
              sx={{
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': { bgcolor: 'primary.dark' },
              }}
            >
              <Refresh />
            </IconButton>
          </motion.div>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              size="small"
              color="success"
              onClick={() => showSuccess('تم حفظ البيانات بنجاح!')}
              sx={{ fontSize: '0.75rem' }}
            >
              نجاح
            </Button>
            <Button
              variant="outlined"
              size="small"
              color="error"
              onClick={() => showError('حدث خطأ أثناء المعالجة!')}
              sx={{ fontSize: '0.75rem' }}
            >
              خطأ
            </Button>
            <Button
              variant="outlined"
              size="small"
              color="warning"
              onClick={() => showWarning('تحذير: يرجى التحقق من البيانات!')}
              sx={{ fontSize: '0.75rem' }}
            >
              تحذير
            </Button>
            <Button
              variant="outlined"
              size="small"
              color="info"
              onClick={() => showInfo('معلومة: النظام يعمل بشكل طبيعي')}
              sx={{ fontSize: '0.75rem' }}
            >
              معلومات
            </Button>
          </Box>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<ReceiptIcon />}
            title="إجمالي الفواتير"
            value={stats.totalInvoices}
            color="#0ea5e9"
            delay={0.1}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<InventoryIcon />}
            title="عدد المنتجات"
            value={stats.totalProducts}
            color="#8b5cf6"
            delay={0.2}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<TrendingUpIcon />}
            title="إجمالي المبيعات"
            value={`${stats.totalSales} ج.م`}
            color="#10b981"
            delay={0.3}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<DebtIcon />}
            title="إجمالي الديون"
            value={`${stats.totalDebts} ج.م`}
            color="#f59e0b"
            delay={0.4}
          />
        </Grid>
      </Grid>

      {/* Recent Activity Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card sx={{ mt: 4 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
              النشاط الأخير
            </Typography>
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body2" color="text.secondary">
                لا توجد أنشطة حديثة
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </motion.div>
    </Box>
  )
}

