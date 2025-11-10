import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState(null)
  const [branch, setBranch] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is logged in from localStorage
    const savedUser = localStorage.getItem('cashier_user')
    const savedBranch = localStorage.getItem('cashier_branch')
    if (savedUser) {
      setUser(JSON.parse(savedUser))
      setIsAuthenticated(true)
    }
    if (savedBranch) {
      setBranch(JSON.parse(savedBranch))
    }
    setLoading(false)
  }, [])

  const login = async (username, password) => {
    try {
      // In a real app, this would be an API call
      // For now, we'll use mock authentication
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      
      if (response.ok) {
        const userData = await response.json()
        setUser(userData)
        setIsAuthenticated(true)
        localStorage.setItem('cashier_user', JSON.stringify(userData))
        return { success: true }
      } else {
        // Mock login for development
        if (username === 'admin' && password === 'admin123') {
          const userData = {
            id: 1,
            username: 'admin',
            name: 'مدير النظام',
            role: 'admin'
          }
          setUser(userData)
          setIsAuthenticated(true)
          localStorage.setItem('cashier_user', JSON.stringify(userData))
          return { success: true }
        }
        return { success: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }
      }
    } catch (error) {
      // Fallback to mock login
      if (username === 'admin' && password === 'admin123') {
        const userData = {
          id: 1,
          username: 'admin',
          name: 'مدير النظام',
          role: 'admin'
        }
        setUser(userData)
        setIsAuthenticated(true)
        localStorage.setItem('cashier_user', JSON.stringify(userData))
        return { success: true }
      }
      return { success: false, error: 'حدث خطأ في الاتصال' }
    }
  }

  const setSelectedBranch = (branchData) => {
    setBranch(branchData)
    if (branchData) {
      localStorage.setItem('cashier_branch', JSON.stringify(branchData))
    } else {
      localStorage.removeItem('cashier_branch')
    }
  }

  const logout = () => {
    setUser(null)
    setBranch(null)
    setIsAuthenticated(false)
    localStorage.removeItem('cashier_user')
    localStorage.removeItem('cashier_branch')
  }

  const updateUser = (userData) => {
    setUser(userData)
    if (userData) {
      localStorage.setItem('cashier_user', JSON.stringify(userData))
    }
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, branch, login, logout, loading, updateUser, setSelectedBranch }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

