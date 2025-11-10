import React, { createContext, useContext, useState } from 'react'
import { Snackbar, Alert, Slide } from '@mui/material'

const NotificationContext = createContext()

export const useNotification = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotification must be used within NotificationProvider')
  }
  return context
}

function SlideTransition(props) {
  return <Slide {...props} direction="down" />
}

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([])

  const showNotification = (message, type = 'info', duration = 5000) => {
    const id = Date.now() + Math.random()
    const notification = {
      id,
      message,
      type,
      duration,
    }

    setNotifications((prev) => [...prev, notification])

    // إزالة الإشعار تلقائياً بعد المدة المحددة
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id))
    }, duration)

    return id
  }

  const showSuccess = (message, duration = 5000) => {
    return showNotification(message, 'success', duration)
  }

  const showError = (message, duration = 5000) => {
    return showNotification(message, 'error', duration)
  }

  const showWarning = (message, duration = 5000) => {
    return showNotification(message, 'warning', duration)
  }

  const showInfo = (message, duration = 5000) => {
    return showNotification(message, 'info', duration)
  }

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }

  return (
    <NotificationContext.Provider
      value={{
        showNotification,
        showSuccess,
        showError,
        showWarning,
        showInfo,
        removeNotification,
      }}
    >
      {children}
      {notifications.map((notification, index) => (
        <Snackbar
          key={notification.id}
          open={true}
          autoHideDuration={notification.duration}
          onClose={() => removeNotification(notification.id)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          TransitionComponent={SlideTransition}
          sx={{
            top: `${index * 80 + 20}px !important`,
            zIndex: 9999 + index,
          }}
        >
          <Alert
            onClose={() => removeNotification(notification.id)}
            severity={notification.type}
            variant="filled"
            elevation={6}
            sx={{
              minWidth: '320px',
              maxWidth: '500px',
              width: '100%',
              fontSize: '0.95rem',
              fontWeight: 500,
              borderRadius: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              '& .MuiAlert-icon': {
                fontSize: '1.5rem',
              },
              '& .MuiAlert-message': {
                padding: '4px 0',
              },
            }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      ))}
    </NotificationContext.Provider>
  )
}


