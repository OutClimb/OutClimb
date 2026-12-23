'use client'

import { useMemo, useState } from 'react'
import { ChevronRight, File, Folder, ImageOff } from 'lucide-react'
import { AssetForm } from '@/components/asset/asset-form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  filterAssetsByExtensions,
  getParentFolderPath,
  joinFolderPath,
  listFolderEntries,
  splitFolderPath,
} from '@/lib/asset-folder'
import useSelfStore, { WRITE_PERMISSION } from '@/stores/self'
import type { Asset } from '@/types/asset'

const BROWSE_TAB = 'browse'
const UPLOAD_TAB = 'upload'

type PickerTab = typeof BROWSE_TAB | typeof UPLOAD_TAB

interface AssetPickerDialogProps {
  open: boolean
  onOpenChange: (isOpen: boolean) => void
  assets: Array<Asset>
  selectedAssetId?: number | null
  onSelect: (assetId: number | null) => void
  extensions?: Array<string>
  title?: string
  clearLabel?: string
}

interface AssetPickerProps extends Omit<AssetPickerDialogProps, 'open' | 'onOpenChange' | 'selectedAssetId'> {
  id?: string
  selectedAssetId: number | null
  placeholder?: string
  disabled?: boolean
}

function PickerBreadcrumb({ folderPath, onOpenFolder }: { folderPath: string; onOpenFolder: (path: string) => void }) {
  const folderNames = splitFolderPath(folderPath)

  return (
    <nav aria-label="Folder" className="flex flex-wrap items-center gap-1 text-sm">
      <Button type="button" variant="ghost" size="sm" onClick={() => onOpenFolder('')}>
        All assets
      </Button>
      {folderNames.map((folderName, index) => {
        const path = folderNames.slice(0, index + 1).reduce(joinFolderPath, '')

        return (
          <span key={path} className="flex items-center gap-1">
            <ChevronRight className="size-4 text-muted-foreground" />
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenFolder(path)}>
              {folderName}
            </Button>
          </span>
        )
      })}
    </nav>
  )
}

type AssetPickerBodyProps = Omit<AssetPickerDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }

function AssetPickerBody({
  assets,
  selectedAssetId = null,
  onSelect,
  onClose,
  extensions = [],
  title = 'Select an asset',
  clearLabel,
}: AssetPickerBodyProps) {
  const { hasPermission } = useSelfStore()
  const selectedAsset = assets.find((asset) => asset.id === selectedAssetId) ?? null
  const [activeTab, setActiveTab] = useState<PickerTab>(BROWSE_TAB)
  const [folderPath, setFolderPath] = useState(selectedAsset ? getParentFolderPath(selectedAsset.fileName) : '')
  const [searchText, setSearchText] = useState('')

  const selectableAssets = useMemo(() => filterAssetsByExtensions(assets, extensions), [assets, extensions])

  const visibleEntries = useMemo(() => {
    const entries = listFolderEntries(selectableAssets, folderPath)
    const normalizedSearch = searchText.trim().toLowerCase()
    if (normalizedSearch === '') return entries

    return entries.filter((entry) => entry.name.toLowerCase().includes(normalizedSearch))
  }, [selectableAssets, folderPath, searchText])

  const handleOpenFolder = (path: string) => {
    setFolderPath(path)
    setSearchText('')
  }

  const handleSelect = (assetId: number | null) => {
    onSelect(assetId)
    onClose()
  }

  const canUpload = hasPermission('asset', WRITE_PERMISSION)
  const acceptedTypesLabel = extensions.map((extension) => `.${extension}`).join(', ')

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          {acceptedTypesLabel === '' ? 'Choose a file.' : `Choose a file (${acceptedTypesLabel}).`}
        </DialogDescription>
      </DialogHeader>
      <Tabs value={activeTab} onValueChange={(tab) => setActiveTab(tab as PickerTab)}>
        {canUpload && (
          <TabsList>
            <TabsTrigger value={BROWSE_TAB}>Select an existing asset</TabsTrigger>
            <TabsTrigger value={UPLOAD_TAB}>Upload a new asset</TabsTrigger>
          </TabsList>
        )}
        <TabsContent value={BROWSE_TAB}>
          <PickerBreadcrumb folderPath={folderPath} onOpenFolder={handleOpenFolder} />
          <Input
            type="search"
            placeholder="Search this folder..."
            aria-label="Search this folder"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          <ul className="max-h-80 overflow-y-auto rounded-lg border">
            {visibleEntries.length === 0 && <li className="p-4 text-center text-muted-foreground">Nothing found</li>}
            {visibleEntries.map((entry) => (
              <li key={entry.kind === 'folder' ? `folder:${entry.path}` : `file:${entry.asset.id}`}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted aria-selected:bg-muted"
                  aria-selected={entry.kind === 'file' && entry.asset.id === selectedAssetId}
                  onClick={() =>
                    entry.kind === 'folder' ? handleOpenFolder(entry.path) : handleSelect(entry.asset.id)
                  }>
                  {entry.kind === 'folder' ? (
                    <Folder className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <File className="size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="truncate">{entry.name}</span>
                </button>
              </li>
            ))}
          </ul>
          {clearLabel && (
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleSelect(null)}>
                <ImageOff />
                {clearLabel}
              </Button>
            </DialogFooter>
          )}
        </TabsContent>
        {canUpload && (
          <TabsContent value={UPLOAD_TAB}>
            <AssetForm
              extensions={extensions}
              folderPath={folderPath}
              onSaved={(asset) => handleSelect(asset.id)}
              onCancel={() => setActiveTab(BROWSE_TAB)}
            />
          </TabsContent>
        )}
      </Tabs>
    </>
  )
}

function AssetPickerContent(props: AssetPickerBodyProps) {
  return (
    <DialogContent className="sm:max-w-xl">
      <AssetPickerBody {...props} />
    </DialogContent>
  )
}

export function AssetPickerDialog({ open, onOpenChange, ...contentProps }: AssetPickerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AssetPickerContent {...contentProps} onClose={() => onOpenChange(false)} />
    </Dialog>
  )
}

export function AssetPicker({
  id,
  placeholder = 'Select an asset',
  disabled = false,
  ...dialogProps
}: AssetPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const selectedAsset = dialogProps.assets.find((asset) => asset.id === dialogProps.selectedAssetId) ?? null

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button id={id} type="button" variant="outline" className="w-full justify-start" disabled={disabled}>
          <span className={selectedAsset ? 'truncate' : 'truncate text-muted-foreground'}>
            {selectedAsset ? selectedAsset.fileName : placeholder}
          </span>
        </Button>
      </DialogTrigger>
      <AssetPickerContent {...dialogProps} onClose={() => setIsOpen(false)} />
    </Dialog>
  )
}
