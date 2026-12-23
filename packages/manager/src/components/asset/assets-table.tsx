'use client'

import { ACTIONS_COLUMN_ID, type DataTableFeatures } from '@/components/data-table/data-table-features'
import type { Asset } from '@/types/asset'
import { createColumnHelper } from '@tanstack/react-table'
import { DataTable } from '@/components/data-table/data-table'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ChevronRight, Folder, Pencil, SquareArrowOutUpRight, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { joinFolderPath, listFolderEntries, splitFolderPath, type AssetEntry } from '@/lib/asset-folder'
import { RowActions } from '@/components/row-actions'
import { useMemo, useState } from 'react'

const columnHelper = createColumnHelper<DataTableFeatures, AssetEntry>()

function getLink(fileName: string) {
  if (import.meta.env.MODE === 'dev') {
    return `http://assets.outclimb.local/${fileName}`
  } else {
    return `https://assets.outclimb.gay/${fileName}`
  }
}

function buildDataColumns(onOpenFolder: (path: string) => void) {
  return columnHelper.columns([
    columnHelper.accessor('name', {
      header: 'File',
      enableSorting: false,
      cell: ({ row }) => {
        const entry = row.original

        if (entry.kind === 'folder') {
          return (
            <button
              type="button"
              className="flex items-center gap-2 hover:underline"
              onClick={() => onOpenFolder(entry.path)}>
              <Folder className="size-4 text-muted-foreground" />
              {entry.name}
            </button>
          )
        }

        return (
          <a href={getLink(entry.asset.fileName)} target="_blank" className="group hover:underline">
            {entry.name} <SquareArrowOutUpRight className="size-3 inline invisible group-hover:visible" />
          </a>
        )
      },
    }),
  ])
}

function buildActionsColumn(onEdit: (id: number) => void, onDelete: (id: number) => void) {
  return columnHelper.display({
    id: ACTIONS_COLUMN_ID,
    header: () => <span className="sr-only">Actions</span>,
    enableHiding: false,
    cell: ({ row }) => {
      const entry = row.original

      if (entry.kind === 'folder') return null

      return (
        <RowActions label={entry.asset.fileName}>
          <DropdownMenuItem onSelect={() => onEdit(entry.asset.id)}>
            <Pencil />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onDelete(entry.asset.id)}>
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </RowActions>
      )
    },
  })
}

function FolderBreadcrumb({ folderPath, onOpenFolder }: { folderPath: string; onOpenFolder: (path: string) => void }) {
  const folderNames = splitFolderPath(folderPath)

  return (
    <nav aria-label="Folder" className="flex items-center gap-1 text-sm">
      <Button variant="ghost" size="sm" onClick={() => onOpenFolder('')}>
        All assets
      </Button>
      {folderNames.map((folderName, index) => {
        const path = folderNames.slice(0, index + 1).reduce(joinFolderPath, '')

        return (
          <span key={path} className="flex items-center gap-1">
            <ChevronRight className="size-4 text-muted-foreground" />
            <Button variant="ghost" size="sm" onClick={() => onOpenFolder(path)}>
              {folderName}
            </Button>
          </span>
        )
      })}
    </nav>
  )
}

export function AssetsTable({
  data,
  canEdit,
  onEdit,
  onDelete,
}: {
  data: Array<Asset>
  canEdit: boolean
  onEdit: (id: number) => void
  onDelete: (id: number) => void
}) {
  const [folderPath, setFolderPath] = useState('')

  const entries = useMemo(() => listFolderEntries(data, folderPath), [data, folderPath])
  const columns = useMemo(() => {
    const dataColumns = buildDataColumns(setFolderPath)
    return canEdit ? [...dataColumns, buildActionsColumn(onEdit, onDelete)] : dataColumns
  }, [canEdit, onEdit, onDelete])

  return (
    <DataTable
      tableId="assets"
      columns={columns}
      data={entries}
      searchPlaceholder="Search this folder..."
      toolbar={<FolderBreadcrumb folderPath={folderPath} onOpenFolder={setFolderPath} />}
    />
  )
}
