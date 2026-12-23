'use client'

import { AssetForm } from '@/components/asset/asset-form'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useCallback } from 'react'
import type { Asset } from '@/types/asset'

interface AssetEditorDialogProps {
  open: boolean
  onOpenChange: (isOpen: boolean) => void
  initialAsset?: Asset
}

export function AssetEditorDialog({ open, onOpenChange, initialAsset }: AssetEditorDialogProps) {
  const closeDialog = useCallback(() => onOpenChange(false), [onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialAsset ? 'Update Asset' : 'Upload Asset'}</DialogTitle>
        </DialogHeader>
        <AssetForm initialAsset={initialAsset} onSaved={closeDialog} onCancel={closeDialog} />
      </DialogContent>
    </Dialog>
  )
}
