import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material'
import {
  Assessment as ReportsIcon,
  DateRange as DateRangeIcon,
  GetApp as DownloadIcon,
} from '@mui/icons-material'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'
import BranchSelector from '../components/BranchSelector'

const COLORS = ['#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444']

export default function Reports() {
  const { branch: defaultBranch } = useAuth()
  const [selectedBranch, setSelectedBranch] = useState(defaultBranch)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reportData, setReportData] = useState(null)

  useEffect(() => {
    setSelectedBranch(defaultBranch)
  }, [defaultBranch])

  useEffect(() => {
    loadReport()
  }, [selectedBranch, startDate, endDate])

  const loadReport = async () => {
    try {
      const report = await dbService.getSalesReport(startDate, endDate, selectedBranch?.id)
      setReportData(report)
    } catch (error) {
      console.error('Error loading report:', error)
      setReportData(null)
    }
  }

  const handleDateChange = () => {
    loadReport()
  }

  // Prepare chart data
  const chartData = reportData?.invoices?.slice(0, 7).map(inv => ({
    date: new Date(inv.created_at).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' }),
    sales: inv.final_amount || 0,
  })) || []

  const categoryData = [
    { name: 'المنتجات بالمخزون', value: reportData?.inStockItems || 0 },
    { name: 'الفواتير', value: reportData?.totalInvoices || 0 },
  ]

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            التقارير
          </Typography>
          <Typography variant="body2" color="text.secondary">
            تقارير المبيعات والإحصائيات
          </Typography>
        </motion.div>
      </Box>

      <Card sx={{ mb: 3, p: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={3}>
            <BranchSelector 
              onBranchChange={setSelectedBranch}
              showAll={true}
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <TextField
              fullWidth
              label="من تاريخ"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              InputProps={{
                startAdornment: <DateRangeIcon sx={{ mr: 1, color: 'text.secondary' }} />,
              }}
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <TextField
              fullWidth
              label="إلى تاريخ"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <Button
              variant="contained"
              fullWidth
              onClick={handleDateChange}
              startIcon={<ReportsIcon />}
            >
              عرض التقرير
            </Button>
          </Grid>
        </Grid>
      </Card>

      <Grid container spacing={3}>
        {/* Summary Cards */}
        <Grid item xs={12} sm={6} md={3}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card sx={{ bgcolor: 'primary.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {reportData?.totalSales?.toFixed(2) || '0.00'} ج.م
                </Typography>
                <Typography variant="body2">إجمالي المبيعات</Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card sx={{ bgcolor: 'secondary.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {reportData?.totalInvoices || 0}
                </Typography>
                <Typography variant="body2">عدد الفواتير</Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card sx={{ bgcolor: 'success.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {reportData?.inStockItems || 0}
                </Typography>
                <Typography variant="body2">عدد العناصر المتوفرة بالمخزون</Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card sx={{ bgcolor: 'warning.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {reportData?.totalInvoices > 0
                    ? (reportData.totalSales / reportData.totalInvoices).toFixed(2)
                    : '0.00'}{' '}
                  ج.م
                </Typography>
                <Typography variant="body2">متوسط الفاتورة</Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card sx={{ bgcolor: 'error.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {reportData?.totalWithdrawals?.toFixed(2) || '0.00'} ج.م
                </Typography>
                <Typography variant="body2">السحوبات والمصروفات</Typography>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* Charts */}
        <Grid item xs={12} md={8}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
                  المبيعات حسب التاريخ
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="sales"
                      stroke="#0ea5e9"
                      strokeWidth={2}
                      name="المبيعات"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        <Grid item xs={12} md={4}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
                  الإحصائيات
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* Recent Invoices */}
        <Grid item xs={12}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
                  الفواتير الأخيرة
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>رقم الفاتورة</TableCell>
                        <TableCell>اسم العميل</TableCell>
                        <TableCell>المبلغ</TableCell>
                        <TableCell>التاريخ</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {reportData?.invoices?.slice(0, 10).map((invoice) => (
                        <TableRow key={invoice.id}>
                          <TableCell>{invoice.invoice_number}</TableCell>
                          <TableCell>{invoice.customer_name || 'غير محدد'}</TableCell>
                          <TableCell>{invoice.final_amount?.toFixed(2)} ج.م</TableCell>
                          <TableCell>
                            {new Date(invoice.created_at).toLocaleDateString('ar-EG')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>
    </Box>
  )
}

