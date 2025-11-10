import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Avatar,
  IconButton,
  Divider,
} from '@mui/material'
import {
  Settings as SettingsIcon,
  Store as StoreIcon,
  Image as ImageIcon,
  Save as SaveIcon,
} from '@mui/icons-material'
import dbService from '../services/database'
import { useNotification } from '../context/NotificationContext'

export default function Profile() {
  const { showSuccess, showError, showWarning } = useNotification()
  const [settings, setSettings] = useState({
    store_name: '',
    logo: '',
  })
  const [logoPreview, setLogoPreview] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const data = await dbService.getSettings() || {}
      setSettings({
        store_name: data.store_name || 'متجري',
        logo: data.logo || '',
      })
      if (data.logo) {
        setLogoPreview(data.logo)
      }
    } catch (error) {
      console.error('Error loading settings:', error)
    }
  }


  const handleSave = async () => {
    setLoading(true)
    try {
      await dbService.updateSetting('store_name', settings.store_name)
      if (settings.logo) {
        await dbService.updateSetting('logo', settings.logo)
      }
      showSuccess('تم حفظ الإعدادات بنجاح')
      // Don't reload - just update state
    } catch (error) {
      console.error('Error saving settings:', error)
      showError('حدث خطأ أثناء حفظ الإعدادات')
    } finally {
      setLoading(false)
    }
  }

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showWarning('حجم الصورة يجب أن يكون أقل من 2 ميجابايت')
        return
      }
      if (!file.type.startsWith('image/')) {
        showWarning('يرجى اختيار صورة')
        return
      }
      
      const reader = new FileReader()
      reader.onload = (event) => {
        const base64 = event.target?.result
        if (base64) {
          setSettings({ ...settings, logo: base64.toString() })
          setLogoPreview(base64.toString())
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemoveLogo = () => {
    setSettings({ ...settings, logo: '' })
    setLogoPreview('')
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            الإعدادات
          </Typography>
          <Typography variant="body2" color="text.secondary">
            إعدادات المتجر والعلامة التجارية
          </Typography>
        </motion.div>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <StoreIcon sx={{ mr: 2, color: 'primary.main' }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  معلومات المتجر
                </Typography>
              </Box>
              <Divider sx={{ mb: 3 }} />

              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="اسم المتجر"
                    value={settings.store_name}
                    onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                    InputProps={{
                      startAdornment: <StoreIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                    }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
                    شعار المتجر
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    {logoPreview ? (
                      <Avatar
                        src={logoPreview}
                        alt="Logo"
                        sx={{ width: 120, height: 120, border: '2px solid #e0e0e0' }}
                      />
                    ) : (
                      <Avatar
                        sx={{
                          width: 120,
                          height: 120,
                          bgcolor: 'grey.200',
                          border: '2px dashed #ccc',
                        }}
                      >
                        <ImageIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
                      </Avatar>
                    )}
                    <Box>
                      <input
                        accept="image/*"
                        style={{ display: 'none' }}
                        id="logo-upload"
                        type="file"
                        onChange={handleLogoChange}
                      />
                      <label htmlFor="logo-upload">
                        <Button
                          variant="outlined"
                          component="span"
                          startIcon={<ImageIcon />}
                          sx={{ mb: 1, display: 'block' }}
                        >
                          {logoPreview ? 'تغيير الشعار' : 'رفع شعار'}
                        </Button>
                      </label>
                      {logoPreview && (
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={handleRemoveLogo}
                          fullWidth
                        >
                          حذف الشعار
                        </Button>
                      )}
                    </Box>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    الحجم الأقصى: 2 ميجابايت. الصيغ المدعومة: JPG, PNG, GIF
                  </Typography>
                </Grid>
              </Grid>

              <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="contained"
                  startIcon={<SaveIcon />}
                  onClick={handleSave}
                  disabled={loading}
                  size="large"
                >
                  حفظ الإعدادات
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                معاينة
              </Typography>
              <Box sx={{ textAlign: 'center', p: 3, bgcolor: 'grey.50', borderRadius: 2 }}>
                {logoPreview ? (
                  <Avatar
                    src={logoPreview}
                    alt="Logo"
                    sx={{ width: 100, height: 100, mx: 'auto', mb: 2 }}
                  />
                ) : (
                  <Avatar
                    sx={{
                      width: 100,
                      height: 100,
                      mx: 'auto',
                      mb: 2,
                      bgcolor: 'grey.300',
                    }}
                  >
                    <StoreIcon sx={{ fontSize: 40 }} />
                  </Avatar>
                )}
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {settings.store_name || 'اسم المتجر'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  نظام الكاشير
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

