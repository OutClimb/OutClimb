import { createCrudStore } from './crud'
import type { Post } from '@/types/post'

export default createCrudStore<Post>('post')
