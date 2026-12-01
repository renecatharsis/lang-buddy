'use client'

import { RichText } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { useEffect, useRef, useState } from 'react'
import { Button } from './ui'

interface Props {
  articleId: number
  onClose: () => void
}

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; title: string; content: SerializedEditorState }

/**
 * Shows an Article on top of the current Card, so looking something up never interrupts practice.
 * Render it with `key={articleId}` so each Article starts from a fresh loading state.
 */
export function ArticleDialog({ articleId, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    dialog.current?.showModal()
    let cancelled = false
    fetch(`/api/articles/${articleId}?depth=0`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((article) => !cancelled && setState({ status: 'ready', title: article.title, content: article.content }))
      .catch(() => !cancelled && setState({ status: 'error' }))
    return () => {
      cancelled = true
    }
  }, [articleId])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-md rounded-3xl bg-surface p-0 text-ink backdrop:bg-black/50"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="overflow-y-auto p-5">
          {state.status === 'loading' && <p className="text-muted">Lädt …</p>}
          {state.status === 'error' && <p>Der Artikel konnte nicht geladen werden. Bist du offline?</p>}
          {state.status === 'ready' && (
            <article className="prose">
              <h2 className="mt-0">{state.title}</h2>
              <RichText data={state.content} />
            </article>
          )}
        </div>
        <div className="border-t border-line p-3">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>
            Schließen
          </Button>
        </div>
      </div>
    </dialog>
  )
}
