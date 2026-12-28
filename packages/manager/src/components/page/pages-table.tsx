'use client'

import { ACTIONS_COLUMN_ID, type DataTableFeatures } from '@/components/data-table/data-table-features'
import { createColumnHelper, type SortingState } from '@tanstack/react-table'
import { DataTable } from '@/components/data-table/data-table'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { formatDateTime } from '@/lib/timezone'
import { HOMEPAGE_SLUG } from '@/lib/page'
import { getPostStatus, POST_STATUS_LABELS } from '@/lib/post'
import { Link } from '@tanstack/react-router'
import { Pencil, Trash2 } from 'lucide-react'
import type { PageSummary } from '@/types/page'
import { RowActions } from '@/components/row-actions'
import { useMemo } from 'react'

const columnHelper = createColumnHelper<DataTableFeatures, PageSummary>()

const SORT_BY_ADDRESS: SortingState = [{ id: 'address', desc: false }]
const UNPUBLISHED_SORT_VALUE = Number.MAX_SAFE_INTEGER
const UNPUBLISHED_LABEL = 'Not published'

const dataColumns = columnHelper.columns([
  columnHelper.accessor('name', { header: 'Name' }),
  columnHelper.accessor((item) => `/${item.slug}`, { id: 'address', header: 'Address' }),
  columnHelper.accessor((item) => POST_STATUS_LABELS[getPostStatus(item, new Date())], {
    id: 'status',
    header: 'Status',
  }),
  columnHelper.accessor(
    (item) => (item.publishedAt === null ? UNPUBLISHED_SORT_VALUE : new Date(item.publishedAt).getTime()),
    {
      id: 'publishedAt',
      header: 'Published',
      enableGlobalFilter: false,
      cell: ({ getValue }) => {
        const publishedAtMs = getValue()
        return publishedAtMs === UNPUBLISHED_SORT_VALUE ? UNPUBLISHED_LABEL : formatDateTime(publishedAtMs)
      },
    },
  ),
])

function buildActionsColumn(canDelete: boolean, canEdit: boolean, onDelete: (id: number) => void) {
  return columnHelper.display({
    id: ACTIONS_COLUMN_ID,
    header: () => <span className="sr-only">Actions</span>,
    enableHiding: false,
    cell: ({ row }) => {
      const canDeletePage = canDelete && row.original.slug !== HOMEPAGE_SLUG
      if (!canEdit && !canDeletePage) return null

      return (
        <RowActions label={row.original.name}>
          {canEdit && (
            <DropdownMenuItem asChild>
              <Link to="/manage/page/$id/edit" params={{ id: String(row.original.id) }}>
                <Pencil />
                Edit
              </Link>
            </DropdownMenuItem>
          )}
          {canDeletePage && canEdit && <DropdownMenuSeparator />}
          {canDeletePage && (
            <DropdownMenuItem variant="destructive" onSelect={() => onDelete(row.original.id)}>
              <Trash2 />
              Delete
            </DropdownMenuItem>
          )}
        </RowActions>
      )
    },
  })
}

export function PagesTable({
  data,
  canDelete,
  canEdit,
  onDelete,
}: {
  data: Array<PageSummary>
  canDelete: boolean
  canEdit: boolean
  onDelete: (id: number) => void
}) {
  const columns = useMemo(
    () => (canDelete || canEdit ? [...dataColumns, buildActionsColumn(canDelete, canEdit, onDelete)] : dataColumns),
    [canDelete, canEdit, onDelete],
  )

  return (
    <DataTable
      tableId="pages"
      columns={columns}
      data={data}
      searchPlaceholder="Search pages..."
      initialSorting={SORT_BY_ADDRESS}
    />
  )
}
