import React, { useState, useEffect } from 'react'
import { FormControl, InputLabel, Select, MenuItem, Box, Chip } from '@mui/material'
import { Store as StoreIcon } from '@mui/icons-material'
import dbService from '../services/database'
import { useAuth } from '../context/AuthContext'

export default function BranchSelector({ onBranchChange, showAll = false }) {
  const { branch: currentBranch } = useAuth()
  const [branches, setBranches] = useState([])
  const [selectedBranchId, setSelectedBranchId] = useState(currentBranch?.id || null)

  useEffect(() => {
    loadBranches()
  }, [])

  useEffect(() => {
    setSelectedBranchId(currentBranch?.id || null)
  }, [currentBranch])

  const loadBranches = async () => {
    try {
      const allBranches = await dbService.getAllBranches() || []
      setBranches(allBranches.filter(b => b.is_active))
    } catch (error) {
      console.error('Error loading branches:', error)
      setBranches([])
    }
  }

  const handleChange = (event) => {
    const branchId = event.target.value
    setSelectedBranchId(branchId)
    const selectedBranch = branches.find(b => b.id === branchId) || null
    if (onBranchChange) {
      onBranchChange(selectedBranch)
    }
  }

  return (
    <FormControl size="small" sx={{ minWidth: 200 }}>
      <InputLabel>الفرع</InputLabel>
      <Select
        value={selectedBranchId || ''}
        label="الفرع"
        onChange={handleChange}
        startAdornment={<StoreIcon sx={{ mr: 1, color: 'text.secondary' }} />}
      >
        {showAll && (
          <MenuItem value="">
            <em>جميع الفروع</em>
          </MenuItem>
        )}
        {branches.map((branch) => (
          <MenuItem key={branch.id} value={branch.id}>
            {branch.name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}

