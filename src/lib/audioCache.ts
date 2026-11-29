'use client'

/** Downloads audio files up front so a Quiz keeps working when the connection drops. */
const cache = new Map<string, string>()

export const preloadAudio = async (urls: (string | null | undefined)[]) => {
  await Promise.all(
    urls
      .filter((url): url is string => !!url && !cache.has(url))
      .map(async (url) => {
        try {
          const response = await fetch(url)
          if (response.ok) cache.set(url, URL.createObjectURL(await response.blob()))
        } catch {
          // fall back to streaming the original URL
        }
      }),
  )
}

export const playAudio = (url: string) => {
  const audio = new Audio(cache.get(url) ?? url)
  void audio.play().catch(() => {})
}
