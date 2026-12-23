import { describe, expect, it } from 'vitest'
import { joinFolderPath, listFolderEntries, splitFolderPath } from './asset-folder'

const assets = [
  { id: 1, fileName: 'logo.png' },
  { id: 2, fileName: 'photos/climb.jpg' },
  { id: 3, fileName: 'photos/2026/gym.jpg' },
  { id: 4, fileName: 'photos/2026/wall.jpg' },
  { id: 5, fileName: 'docs/waiver.pdf' },
]

describe('listFolderEntries', () => {
  it('lists root folders before root files', () => {
    expect(listFolderEntries(assets, '')).toEqual([
      { kind: 'folder', name: 'docs', path: 'docs' },
      { kind: 'folder', name: 'photos', path: 'photos' },
      { kind: 'file', name: 'logo.png', asset: assets[0] },
    ])
  })

  it('lists nested folders and files once each', () => {
    expect(listFolderEntries(assets, 'photos')).toEqual([
      { kind: 'folder', name: '2026', path: 'photos/2026' },
      { kind: 'file', name: 'climb.jpg', asset: assets[1] },
    ])
  })

  it('does not match folders that only share a name prefix', () => {
    expect(listFolderEntries([{ id: 1, fileName: 'photos-old/a.jpg' }], 'photos')).toEqual([])
  })
})

describe('folder paths', () => {
  it('joins and splits paths', () => {
    expect(joinFolderPath('', 'photos')).toBe('photos')
    expect(joinFolderPath('photos', '2026')).toBe('photos/2026')
    expect(splitFolderPath('photos/2026')).toEqual(['photos', '2026'])
    expect(splitFolderPath('')).toEqual([])
  })
})
