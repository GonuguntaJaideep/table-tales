/**
 * Your own photos of dishes, kept in this browser only (IndexedDB). Nothing is uploaded anywhere.
 * Each photo is a small ready-to-draw image (a data URL) plus its measured shape, keyed by the dish id.
 * (A data URL, not a blob URL: the card export fetches images itself and blob URLs break there.)
 */
import { OWN_PHOTO_SHAPE, type OwnPhoto } from './prepareOwnPhoto'

const DB_NAME = 'table-tales'
const STORE = 'own-photos'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const request = work(db.transaction(STORE, mode).objectStore(STORE))
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      }),
  )
}

/** Every saved photo, as { dishId: photo }. Empty (not an error) when storage isn't available. */
export async function loadOwnPhotos(): Promise<Record<string, OwnPhoto>> {
  try {
    const db = await open()
    return await new Promise((resolve, reject) => {
      const photos: Record<string, OwnPhoto> = {}
      const request = db.transaction(STORE).objectStore(STORE).openCursor()
      request.onsuccess = () => {
        const cursor = request.result
        if (!cursor) return resolve(photos)
        const value = cursor.value as OwnPhoto | string
        // The first version saved just the data URL (a round photo); keep those working.
        photos[String(cursor.key)] = typeof value === 'string' ? { src: value, ...OWN_PHOTO_SHAPE } : value
        cursor.continue()
      }
      request.onerror = () => reject(request.error)
    })
  } catch {
    return {}
  }
}

export const saveOwnPhoto = (dishId: string, photo: OwnPhoto) => run('readwrite', (s) => s.put(photo, dishId))
export const deleteOwnPhoto = (dishId: string) => run('readwrite', (s) => s.delete(dishId))
