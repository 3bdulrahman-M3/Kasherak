import { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Invoices from './pages/Invoices'
import Inventory from './pages/Inventory'
import Stocktaking from './pages/Stocktaking'
import Suppliers from './pages/Suppliers'
import PurchaseInvoices from './pages/PurchaseInvoices'
import Debts from './pages/Debts'
import Reports from './pages/Reports'
import PurchaseDebts from './pages/PurchaseDebts'
import Withdrawals from './pages/Withdrawals'
import Employees from './pages/Employees'
import Profile from './pages/Profile'
import Branches from './pages/Branches'
import PurchaseItems from './pages/PurchaseItems'
import Layout from './components/Layout'
import GlobalAlert from './components/GlobalAlert'
import { NotificationProvider } from './context/NotificationContext'
import { AuthProvider, useAuth } from './context/AuthContext'

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }
  
  return isAuthenticated ? children : <Navigate to="/login" />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="invoices" element={<Invoices />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="stocktaking" element={<Stocktaking />} />
        <Route path="suppliers" element={<Suppliers />} />
        <Route path="purchase-invoices" element={<PurchaseInvoices />} />
        <Route path="debts" element={<Debts />} />
        <Route path="withdrawals" element={<Withdrawals />} />
        <Route path="employees" element={<Employees />} />
        <Route path="reports" element={<Reports />} />
        <Route path="profile" element={<Profile />} />
        <Route path="purchase-debts" element={<PurchaseDebts />} />
        <Route path="branches" element={<Branches />} />
        <Route path="purchase-items" element={<PurchaseItems />} />
      </Route>
    </Routes>
  )
}

function App() {
  useEffect(() => {
    const originalAlert = window.alert
    window.alert = (msg) => {
      window.dispatchEvent(new CustomEvent('app-alert', { detail: { message: String(msg) } }))
    }
    return () => {
      window.alert = originalAlert
    }
  }, [])

  return (
    <AuthProvider>
      <NotificationProvider>
        <GlobalAlert />
        <AppRoutes />
      </NotificationProvider>
    </AuthProvider>
  )
}

export default App

