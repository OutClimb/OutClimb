import { createCrudStore } from './crud'
import type { PageSummary } from '@/types/page'

export default createCrudStore<PageSummary>('page')
