import { isCancel } from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { api, getErrorMessage } from './api'

type Result<T> =
  | { path: string; version: number; status: 'success'; data: T }
  | { path: string; version: number; status: 'error'; message: string }

interface Options {
  /** Keep showing the previous data while new data loads (good for search and paging). */
  keepPrevious?: boolean
}

/** Loads data from the API. Changing the path, or calling reload(), fetches again. */
export function useApi<T>(path: string, options: Options = {}) {
  const { keepPrevious = false } = options
  const [result, setResult] = useState<Result<T> | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api
      .get<T>(path, { signal: controller.signal })
      .then(({ data }) => setResult({ path, version, status: 'success', data }))
      .catch((error: unknown) => {
        if (isCancel(error)) {
          return
        }
        setResult({ path, version, status: 'error', message: getErrorMessage(error) })
      })
    return () => controller.abort()
  }, [path, version])

  const reload = useCallback(() => setVersion((value) => value + 1), [])

  // Ignore a result that belongs to an earlier path or an earlier reload.
  const current = result && result.path === path && result.version === version ? result : null
  const shown = current ?? (keepPrevious ? result : null)

  return {
    loading: current === null,
    data: shown?.status === 'success' ? shown.data : null,
    error: current?.status === 'error' ? current.message : null,
    reload,
  }
}