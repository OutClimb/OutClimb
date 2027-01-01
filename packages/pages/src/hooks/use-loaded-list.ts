import { useEffect, useState } from 'react'

export type LoadedList<Item> = {
  items?: Item[]
  errorMessage?: string
}

export function useLoadedList<Item>(fetchItems: (count: number) => Promise<Item[]>, count: number): LoadedList<Item> {
  const [list, setList] = useState<LoadedList<Item>>({})

  useEffect(() => {
    let isStale = false

    fetchItems(count).then(
      (items) => !isStale && setList({ items }),
      (error: Error) => !isStale && setList({ errorMessage: error.message }),
    )

    return () => {
      isStale = true
    }
  }, [fetchItems, count])

  return list
}
