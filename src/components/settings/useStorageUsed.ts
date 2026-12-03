import { useEffect, useState } from 'react'

/** How much this site stores in the browser, as "3.2 MB" (null where the browser doesn't say) */
export function useStorageUsed() {
  const [used, setUsed] = useState<string | null>(null)
  useEffect(() => {
    void navigator.storage
      ?.estimate?.()
      .then(({ usage }) => {
        if (usage === undefined) return
        const mb = usage / 1024 / 1024
        setUsed(mb < 1 ? `${Math.max(1, Math.round(usage / 1024))} KB` : `${mb.toFixed(mb < 10 ? 1 : 0)} MB`)
      })
      .catch(() => undefined)
  }, [])
  return used
}
