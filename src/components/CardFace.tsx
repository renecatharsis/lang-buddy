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
      className="inline-flex size-12 items-center justify-center rounded-full bg-inset text-accent hover:bg-line active:scale-95"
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
      <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl bg-surface p-6 text-center shadow-sm ring-1 ring-line">
        <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted uppercase">
          <span>{DIRECTION_LABEL[card.direction]}</span>
          {badge && <span className="rounded-full bg-warn px-2 py-0.5 text-on-warn">{badge}</span>}
        </div>

        <p lang={isRecognition ? 'ru' : 'de'} className="text-4xl leading-tight font-semibold break-words">
          {prompt}
        </p>
        {word.hint && <p className="text-muted">({word.hint})</p>}
        {isRecognition && <AudioButton url={word.audioUrl} />}

        {revealed && (
          <div className="mt-2 flex w-full flex-col items-center gap-3 border-t border-line pt-5">
            <p lang={isRecognition ? 'de' : 'ru'} className="text-3xl leading-tight font-semibold text-accent break-words">
              {answer}
            </p>
            <p className="font-mono text-lg text-muted">{word.transcription}</p>
            {!isRecognition && <AudioButton url={word.audioUrl} />}
            {(word.exampleRu || word.exampleDe) && (
              <div className="w-full rounded-2xl bg-inset p-3 text-left text-sm">
                {word.exampleRu && <p lang="ru">{word.exampleRu}</p>}
                {word.exampleDe && <p className="text-muted">{word.exampleDe}</p>}
              </div>
            )}
            {word.articles.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                {word.articles.map((article) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => setArticleId(article.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-inset px-3 py-1 text-sm hover:bg-line"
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
