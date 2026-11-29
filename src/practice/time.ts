export const TIME_ZONE = 'Europe/Berlin'

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The calendar day (YYYY-MM-DD) in Europe/Berlin that `date` falls on. Days reset at Berlin midnight. */
export const berlinDay = (date: Date): string => dayFormat.format(date)
