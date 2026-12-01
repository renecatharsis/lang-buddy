'use client'

import { useRowLabel } from '@payloadcms/ui'

/** Shows a Letter row as "Ж ж – Sch (stimmhaft)" so the collapsed list stays readable. */
export function LetterRowLabel() {
  const { data, rowNumber } = useRowLabel<{ letter?: string; german?: string }>()
  if (!data?.letter) return <span>Buchstabe {(rowNumber ?? 0) + 1}</span>
  return <span>{data.german ? `${data.letter} – ${data.german}` : data.letter}</span>
}
