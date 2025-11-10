import React from 'react'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material'

export default function GlobalAlert() {
  const [open, setOpen] = React.useState(false)
  const [message, setMessage] = React.useState('')

  React.useEffect(() => {
    const handler = (e) => {
      const msg = e?.detail?.message
      setMessage(typeof msg === 'string' ? msg : String(msg))
      setOpen(true)
    }
    window.addEventListener('app-alert', handler)
    return () => window.removeEventListener('app-alert', handler)
  }, [])

  return (
    <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>تنبيه</DialogTitle>
      <DialogContent>
        <Typography sx={{ mt: 1 }}>{message}</Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={() => setOpen(false)}>حسناً</Button>
      </DialogActions>
    </Dialog>
  )
}


