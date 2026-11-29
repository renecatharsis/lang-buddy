'use client'

import { BookOpen, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { playAudio } from '@/lib/audioCache'
import type { CardView } from '@/practice/service'
import type { Grade } from '@/practice/types'
import { ArticleDialog } from './ArticleDialog'
import { Button } from './ui'

const DIRECTION_LABEL = {
  recognition: 'Russisch → Deutsch',
  recall: 'Deutsch → Russisch',
}

function AudioButton({ url }: { url: string | null }) {
  if (!url) return null
  return (
    <button
      type="button"
      onClick={() => playAudio(url)}
      aria-label="Aussprache anhören"
      className="inline-flex size-12 items-center justify-center rounded-full bg-slate-100 text-accent hover:bg-slate-200 active:scale-95 dark:bg-slate-800 dark:hover:bg-slate-700"
    >
      <Volume2 className="size-6" />
    </button>
  )
}

interface Props {
  card: CardView
  revealed: boolean
  onReveal: () => void
  onGrade: (grade: Grade) => void
  badge?: string
}

/**
 * One Card. The prompt shows the side to translate (with the Hint); the answer side adds the translation,
 * Transcription, example sentence and related Articles. A Recall prompt never offers audio or the Transcription.
 */
export function CardFace({ card, revealed, onReveal, onGrade, badge }: Props) {
  const [articleId, setArticleId] = useState<number | null>(null)
  const { word } = card
  const isRecognition = card.direction === 'recognition'
  const prompt = isRecognition ? word.russian : word.german
  const answer = isRecognition ? word.german : word.russian

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-slate-500 uppercase">
          <span>{DIRECTION_LABEL[card.direction]}</span>
          {badge && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">{badge}</span>}
        </div>

        <p lang={isRecognition ? 'ru' : 'de'} className="text-4xl leading-tight font-semibold break-words">
          {prompt}
        </p>
        {word.hint && <p className="text-slate-500">({word.hint})</p>}
        {isRecognition && <AudioButton url={word.audioUrl} />}

        {revealed && (
          <div className="mt-2 flex w-full flex-col items-center gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <p lang={isRecognition ? 'de' : 'ru'} className="text-3xl leading-tight font-semibold text-accent break-words">
              {answer}
            </p>
            <p className="font-mono text-lg text-slate-600 dark:text-slate-300">{word.transcription}</p>
            {!isRecognition && <AudioButton url={word.audioUrl} />}
            {(word.exampleRu || word.exampleDe) && (
              <div className="w-full rounded-2xl bg-slate-50 p-3 text-left text-sm dark:bg-slate-800/60">
                {word.exampleRu && <p lang="ru">{word.exampleRu}</p>}
                {word.exampleDe && <p className="text-slate-500">{word.exampleDe}</p>}
              </div>
            )}
            {word.articles.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                {word.articles.map((article) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => setArticleId(article.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-sm hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                  >
                    <BookOpen className="size-4" /> {article.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {revealed ? (
          <>
            <Button variant="bad" onClick={() => onGrade('didnt')}>
              Nicht gewusst
            </Button>
            <Button variant="good" onClick={() => onGrade('knew')}>
              Gewusst
            </Button>
          </>
        ) : (
          <Button className="col-span-2" onClick={onReveal}>
            Zeigen
          </Button>
        )}
      </div>

      {articleId !== null && <ArticleDialog key={articleId} articleId={articleId} onClose={() => setArticleId(null)} />}
    </div>
  )
}
