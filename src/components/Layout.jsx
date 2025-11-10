import React from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  IconButton,
  Badge,
  Collapse,
} from '@mui/material'
import {
  Dashboard as DashboardIcon,
  Receipt as ReceiptIcon,
  Inventory2 as InventoryIcon,
  Assignment as StocktakingIcon,
  AccountBalance as DebtIcon,
  Assessment as ReportsIcon,
  Logout as LogoutIcon,
  Menu as MenuIcon,
  AccountCircle,
  Business as BusinessIcon,
  ShoppingCart as ShoppingCartIcon,
  MoneyOff as WithdrawIcon,
  People as PeopleIcon,
  ExpandLess,
  ExpandMore,
  Settings as SettingsIcon,
  Person as PersonIcon,
} from '@mui/icons-material'
import { useAuth } from '../context/AuthContext'
import dbService from '../services/database'

const drawerWidth = 280

const menuItems = [
  { text: 'لوحة التحكم', icon: <DashboardIcon />, path: '/' },
  {
    text: 'الفواتير',
    icon: <ReceiptIcon />,
    items: [
      { text: 'فواتير المبيعات', icon: <ReceiptIcon />, path: '/invoices' },
      { text: 'فواتير الشراء', icon: <ShoppingCartIcon />, path: '/purchase-invoices' },
    ]
  },
  {
    text: 'المخزون',
    icon: <InventoryIcon />,
    items: [
      { text: 'المخزون', icon: <InventoryIcon />, path: '/inventory' },
      { text: 'الموردين', icon: <BusinessIcon />, path: '/suppliers' },
      { text: 'جرد المخزون', icon: <StocktakingIcon />, path: '/stocktaking' },
      { text: 'أصناف المشتريات', icon: <ShoppingCartIcon />, path: '/purchase-items' },
    ]
  },
  {
    text: 'العمليات',
    icon: <DebtIcon />,
    items: [
      { text: 'الديون والمدفوعات', icon: <DebtIcon />, path: '/debts' },
      { text: 'أجل الموردين', icon: <DebtIcon />, path: '/purchase-debts' },
      { text: 'سحوبات ومصروفات', icon: <WithdrawIcon />, path: '/withdrawals' },
      { text: 'الموظفون والمرتبات', icon: <PeopleIcon />, path: '/employees' },
    ]
  },
  { text: 'التقارير', icon: <ReportsIcon />, path: '/reports' },
  { text: 'الفروع', icon: <BusinessIcon />, path: '/branches' },
  { text: 'الإعدادات', icon: <SettingsIcon />, path: '/profile' },
]

export default function Layout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [anchorEl, setAnchorEl] = React.useState(null)
  const [openMenus, setOpenMenus] = React.useState({})
  const [storeSettings, setStoreSettings] = React.useState({ store_name: '', logo: '' })

  React.useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await dbService.getSettings() || {}
        setStoreSettings({
          store_name: settings.store_name || 'نظام الكاشير',
          logo: settings.logo || ''
        })
      } catch (error) {
        console.error('Error loading store settings:', error)
      }
    }
    
    loadSettings()
    
    // Listen for settings updates
    const handleStorageChange = () => {
      loadSettings()
    }
    window.addEventListener('focus', handleStorageChange)
    return () => window.removeEventListener('focus', handleStorageChange)
  }, [])

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen)
  }

  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleSubmenuToggle = (text) => {
    setOpenMenus(prev => ({
      ...prev,
      [text]: !prev[text]
    }))
  }

  const isItemActive = (item) => {
    if (item.path) {
      return location.pathname === item.path
    }
    if (item.items) {
      return item.items.some(subItem => location.pathname === subItem.path)
    }
    return false
  }

  const drawer = (
    <Box sx={{ height: '100%', background: 'linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%)' }}>
      <Box sx={{ p: 3, textAlign: 'center', color: 'white' }}>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, type: 'spring' }}
        >
          <Avatar
            src={storeSettings.logo}
            sx={{
              width: 80,
              height: 80,
              mx: 'auto',
              mb: 2,
              bgcolor: storeSettings.logo ? 'transparent' : 'rgba(255,255,255,0.2)',
              fontSize: '2rem',
              border: storeSettings.logo ? '2px solid rgba(255,255,255,0.3)' : 'none',
            }}
          >
            {!storeSettings.logo && (user?.name?.charAt(0) || 'U')}
          </Avatar>
        </motion.div>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
          {storeSettings.store_name || 'نظام الكاشير'}
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.9 }}>
          {user?.name || 'المستخدم'}
        </Typography>
      </Box>
      <List sx={{ px: 2, pt: 2 }}>
        {menuItems.map((item, index) => {
          const hasSubmenu = item.items && item.items.length > 0
          const isOpen = openMenus[item.text] || false
          const isActive = isItemActive(item)

          return (
            <motion.div
              key={item.text || item.path}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => {
                    if (hasSubmenu) {
                      handleSubmenuToggle(item.text)
                    } else if (item.path) {
                      navigate(item.path)
                      setMobileOpen(false)
                    }
                  }}
                  sx={{
                    borderRadius: 2,
                    bgcolor: isActive && !hasSubmenu ? 'rgba(255,255,255,0.2)' : 'transparent',
                    color: 'white',
                    '&:hover': {
                      bgcolor: 'rgba(255,255,255,0.15)',
                    },
                    transition: 'all 0.3s ease',
                  }}
                >
                  <ListItemIcon sx={{ color: 'white', minWidth: 40 }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText primary={item.text} />
                  {hasSubmenu && (isOpen ? <ExpandLess /> : <ExpandMore />)}
                </ListItemButton>
              </ListItem>
              {hasSubmenu && (
                <Collapse in={isOpen} timeout="auto" unmountOnExit>
                  <List component="div" disablePadding>
                    {item.items.map((subItem) => {
                      const isSubActive = location.pathname === subItem.path
                      return (
                        <ListItemButton
                          key={subItem.path}
                          onClick={() => {
                            navigate(subItem.path)
                            setMobileOpen(false)
                          }}
                          sx={{
                            pl: 4,
                            borderRadius: 2,
                            bgcolor: isSubActive ? 'rgba(255,255,255,0.2)' : 'transparent',
                            color: 'white',
                            '&:hover': {
                              bgcolor: 'rgba(255,255,255,0.15)',
                            },
                            transition: 'all 0.3s ease',
                          }}
                        >
                          <ListItemIcon sx={{ color: 'white', minWidth: 40 }}>
                            {subItem.icon}
                          </ListItemIcon>
                          <ListItemText primary={subItem.text} />
                        </ListItemButton>
                      )
                    })}
                  </List>
                </Collapse>
              )}
            </motion.div>
          )
        })}
      </List>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          bgcolor: 'white',
          color: 'text.primary',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1, gap: 2 }}>
            {storeSettings.logo && (
              <Avatar
                src={storeSettings.logo}
                alt="Store Logo"
                sx={{ width: 40, height: 40 }}
              />
            )}
            <Typography variant="h6" noWrap component="div" sx={{ fontWeight: 700 }}>
              {storeSettings.store_name || 'نظام الكاشير'}
            </Typography>
            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1, ml: 2, pl: 2, borderLeft: '1px solid', borderColor: 'divider' }}>
              <Typography variant="body2" color="text.secondary">
                {(() => {
                  // Find current page name
                  const currentItem = menuItems.find(item => {
                    if (item.path === location.pathname) return true
                    if (item.items) {
                      return item.items.some(subItem => subItem.path === location.pathname)
                    }
                    return false
                  })
                  
                  if (currentItem) {
                    if (currentItem.path === location.pathname) {
                      return currentItem.text
                    }
                    if (currentItem.items) {
                      const subItem = currentItem.items.find(sub => sub.path === location.pathname)
                      return subItem ? subItem.text : 'لوحة التحكم'
                    }
                  }
                  return 'لوحة التحكم'
                })()}
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={handleMenuClick} sx={{ ml: 2 }}>
            <SettingsIcon sx={{ color: 'primary.main' }} />
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem 
              onClick={() => {
                navigate('/profile')
                handleMenuClose()
              }}
            >
              <PersonIcon sx={{ mr: 1 }} />
              إعدادات الحساب
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <LogoutIcon sx={{ mr: 1 }} />
              تسجيل الخروج
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              background: 'linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%)',
              color: 'white',
              minHeight: '100vh',
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              background: 'linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%)',
              color: 'white',
              minHeight: '100vh',
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          mt: 8,
          bgcolor: '#f8fafc',
          minHeight: '100vh',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Outlet />
        </motion.div>
      </Box>
    </Box>
  )
}

