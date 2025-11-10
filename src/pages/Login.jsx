import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Box,
  Card,
  TextField,
  Button,
  Typography,
  Alert,
  Container,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material'
import { Login as LoginIcon, AccountCircle, Lock, Store } from '@mui/icons-material'
import { useAuth } from '../context/AuthContext'
import dbService from '../services/database'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [selectedBranchId, setSelectedBranchId] = useState('')
  const [branches, setBranches] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showBranchSelection, setShowBranchSelection] = useState(false)
  const { login, setSelectedBranch } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    loadBranches()
  }, [])

  const loadBranches = async () => {
    try {
      const allBranches = await dbService.getBranches() || []
      setBranches(allBranches)
    } catch (error) {
      console.error('Error loading branches:', error)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await login(username, password)
    
    if (result.success) {
      if (branches.length === 0) {
        // No branches, create default and proceed
        try {
          const defaultBranch = await dbService.addBranch({
            name: 'الفرع الرئيسي',
            address: '',
            is_active: true
          })
          setSelectedBranch(defaultBranch)
          navigate('/')
        } catch (err) {
          console.error('Error creating default branch:', err)
          navigate('/')
        }
      } else if (branches.length === 1) {
        // Only one branch, auto-select it
        setSelectedBranch(branches[0])
        navigate('/')
      } else {
        // Multiple branches, show selection
        setShowBranchSelection(true)
      }
    } else {
      setError(result.error || 'فشل تسجيل الدخول')
    }
    
    setLoading(false)
  }

  const handleBranchSelect = () => {
    if (!selectedBranchId) {
      setError('يرجى اختيار فرع')
      return
    }
    
    const branch = branches.find(b => b.id === parseInt(selectedBranchId))
    if (branch) {
      setSelectedBranch(branch)
      navigate('/')
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated background elements */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          rotate: [0, 90, 0],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'linear',
        }}
        style={{
          position: 'absolute',
          width: '300px',
          height: '300px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '50%',
          top: '-100px',
          right: '-100px',
        }}
      />
      <motion.div
        animate={{
          scale: [1, 1.3, 1],
          rotate: [0, -90, 0],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: 'linear',
        }}
        style={{
          position: 'absolute',
          width: '400px',
          height: '400px',
          background: 'rgba(255,255,255,0.08)',
          borderRadius: '50%',
          bottom: '-150px',
          left: '-150px',
        }}
      />

      <Container maxWidth="sm">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, type: 'spring' }}
        >
          <Card
            sx={{
              p: 4,
              borderRadius: 4,
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(10px)',
            }}
          >
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              >
                <Box
                  sx={{
                    width: 80,
                    height: 80,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 2,
                  }}
                >
                  <LoginIcon sx={{ fontSize: 40, color: 'white' }} />
                </Box>
              </motion.div>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                نظام الكاشير
              </Typography>
              <Typography variant="body2" color="text.secondary">
                قم بتسجيل الدخول للوصول إلى النظام
              </Typography>
            </Box>

            {error && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
              </motion.div>
            )}

            {!showBranchSelection ? (
              <form onSubmit={handleLogin}>
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
              >
                <TextField
                  fullWidth
                  label="اسم المستخدم"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  margin="normal"
                  required
                  InputProps={{
                    startAdornment: (
                      <AccountCircle sx={{ mr: 1, color: 'text.secondary' }} />
                    ),
                  }}
                  sx={{ mb: 2 }}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
              >
                <TextField
                  fullWidth
                  label="كلمة المرور"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  margin="normal"
                  required
                  InputProps={{
                    startAdornment: (
                      <Lock sx={{ mr: 1, color: 'text.secondary' }} />
                    ),
                  }}
                  sx={{ mb: 3 }}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  size="large"
                  disabled={loading}
                  sx={{
                    py: 1.5,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                    },
                  }}
                >
                  {loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
                </Button>
              </motion.div>
            </form>
            ) : (
              <Box>
                <Typography variant="h6" sx={{ mb: 3, textAlign: 'center', fontWeight: 700 }}>
                  اختر الفرع
                </Typography>
                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel>الفرع</InputLabel>
                  <Select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    label="الفرع"
                    startAdornment={<Store sx={{ mr: 1, color: 'text.secondary' }} />}
                  >
                    {branches.map((branch) => (
                      <MenuItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={handleBranchSelect}
                  disabled={!selectedBranchId}
                  sx={{
                    py: 1.5,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                    },
                  }}
                >
                  متابعة
                </Button>
              </Box>
            )}

            {!showBranchSelection && (
              <Box sx={{ mt: 3, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  بيانات الدخول الافتراضية: admin / admin123
                </Typography>
              </Box>
            )}
          </Card>
        </motion.div>
      </Container>
    </Box>
  )
}

