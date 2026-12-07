import type { AcademicYear } from '../types'
import { kenyaToday } from './format'

export interface TermOption {
  id: string
  label: string
  startDate: string
  endDate: string
}

export function toTermOptions(years: AcademicYear[]): TermOption[] {
  return years
    .flatMap((year) =>
      year.terms.map((term) => ({
        id: term.id,
        label: `${term.name} ${year.name}`,
        startDate: term.startDate,
        endDate: term.endDate,
      })),
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
}

/** The term happening now, otherwise the most recent one that has started. */
export function defaultTermId(options: TermOption[]): string | undefined {
  const today = kenyaToday()
  const running = options.find(
    (option) => option.startDate.slice(0, 10) <= today && today <= option.endDate.slice(0, 10),
  )
  if (running) {
    return running.id
  }
  const started = options.filter((option) => option.startDate.slice(0, 10) <= today)
  return (started.length > 0 ? started[started.length - 1] : options[0])?.id
}