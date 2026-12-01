/**
 * Your own photos of dishes, kept in this browser only (IndexedDB). Nothing is uploaded anywhere.
 * Each photo is a small ready-to-draw image stored as a data URL, keyed by the dish id.
 * (A data URL, not a blob URL: the card export fetches images itself and blob URLs break there.)
 */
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

/** Every saved photo, as { dishId: dataUrl }. Empty (not an error) when storage isn't available. */
export async function loadOwnPhotos(): Promise<Record<string, string>> {
  try {
    const db = await open()
    return await new Promise((resolve, reject) => {
      const photos: Record<string, string> = {}
      const request = db.transaction(STORE).objectStore(STORE).openCursor()
      request.onsuccess = () => {
        const cursor = request.result
        if (!cursor) return resolve(photos)
        photos[String(cursor.key)] = String(cursor.value)
        cursor.continue()
      }
      request.onerror = () => reject(request.error)
    })
  } catch {
    return {}
  }
}

export const saveOwnPhoto = (dishId: string, dataUrl: string) => run('readwrite', (s) => s.put(dataUrl, dishId))
export const deleteOwnPhoto = (dishId: string) => run('readwrite', (s) => s.delete(dishId))
