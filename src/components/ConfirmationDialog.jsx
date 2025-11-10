import React from 'react'
import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material'

export default function ConfirmationDialog({ open, title, message, onConfirm, onCancel }) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle sx={{ fontWeight: 700 }}>{title || 'تأكيد'}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mt: 1 }}>
          {message}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} color="inherit">
          إلغاء
        </Button>
        <Button onClick={onConfirm} variant="contained" color="error">
          تأكيد
        </Button>
      </DialogActions>
    </Dialog>
  )
}


