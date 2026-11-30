import {
  countdownLabel,
  dateBounds,
  daysUntil,
  editDateBounds,
  matchTypeLabel,
  nextMatches,
  parseMatchDate,
  roundLabel,
  todayIso,
} from '@/types/matchSchedule'
import { makeMatch } from '../../utils/factories'

function isoDay(offsetDays: number) {
  const d = new Date(2025, 5, 15 + offsetDays)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2025, 5, 15, 22, 30))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('daysUntil', () => {
  it('counts whole calendar days, ignoring the time of day', () => {
    expect(daysUntil(isoDay(0))).toBe(0)
    expect(daysUntil(isoDay(1))).toBe(1)
    expect(daysUntil(isoDay(7))).toBe(7)
  })

  it('is negative for past dates', () => {
    expect(daysUntil(isoDay(-1))).toBe(-1)
    expect(daysUntil(isoDay(-30))).toBe(-30)
  })

  it('works across month and year boundaries', () => {
    expect(daysUntil('2025-07-01')).toBe(16)
    expect(daysUntil('2026-01-01')).toBe(200)
  })
})

describe('countdownLabel', () => {
  it.each([
    [-3, 'po terminie'],
    [-1, 'po terminie'],
    [0, 'dzisiaj'],
    [1, 'jutro'],
    [2, 'za 2 dni'],
    [30, 'za 30 dni'],
  ])('%i days -> %s', (days, label) => {
    expect(countdownLabel(days)).toBe(label)
  })
})

describe('nextMatches', () => {
  it('keeps only upcoming planned matches, soonest first, limited to the requested count', () => {
    const matches = [
      makeMatch({ id: 1, date: isoDay(10) }),
      makeMatch({ id: 2, date: isoDay(2) }),
      makeMatch({ id: 3, date: isoDay(-2) }),
      makeMatch({ id: 4, date: isoDay(5), status: 'Played', scoreFor: 1, scoreAgainst: 0 }),
      makeMatch({ id: 5, date: isoDay(0) }),
      makeMatch({ id: 6, date: isoDay(20) }),
    ]

    expect(nextMatches(matches, 3).map((m) => m.id)).toEqual([5, 2, 1])
  })

  it('returns an empty list when nothing is upcoming', () => {
    expect(nextMatches([makeMatch({ date: isoDay(-5) })], 3)).toEqual([])
    expect(nextMatches([], 3)).toEqual([])
  })

  it('does not reorder the input array', () => {
    const matches = [makeMatch({ id: 1, date: isoDay(9) }), makeMatch({ id: 2, date: isoDay(1) })]

    nextMatches(matches, 2)

    expect(matches.map((m) => m.id)).toEqual([1, 2])
  })
})

describe('matchTypeLabel', () => {
  it('shows the team league for league matches, falling back to the generic label', () => {
    expect(matchTypeLabel(makeMatch({ matchType: 'League' }), 'Ekstraklasa')).toBe('Ekstraklasa')
    expect(matchTypeLabel(makeMatch({ matchType: 'League' }), null)).toBe('Ligowy')
  })

  it('shows the competition for cup matches, falling back to the generic label', () => {
    expect(matchTypeLabel(makeMatch({ matchType: 'Cup', competition: 'Puchar Polski' }), 'Ekstraklasa')).toBe('Puchar Polski')
    expect(matchTypeLabel(makeMatch({ matchType: 'Cup', competition: null }), null)).toBe('Pucharowy')
  })

  it('translates other known types and passes unknown ones through', () => {
    expect(matchTypeLabel(makeMatch({ matchType: 'Friendly' }), null)).toBe('Towarzyski')
    expect(matchTypeLabel(makeMatch({ matchType: 'Exhibition' }), null)).toBe('Exhibition')
  })

  it('shows a dash when the type is not set', () => {
    expect(matchTypeLabel(makeMatch({ matchType: null }), 'Ekstraklasa')).toBe('-')
  })
})

describe('parseMatchDate', () => {
  it('builds a local date without timezone shifts', () => {
    const date = parseMatchDate('2025-03-09')

    expect(date.getFullYear()).toBe(2025)
    expect(date.getMonth()).toBe(2)
    expect(date.getDate()).toBe(9)
    expect(date.getHours()).toBe(0)
  })
})

describe('roundLabel', () => {
  it('is null without a round', () => {
    expect(roundLabel(makeMatch({ round: null }))).toBeNull()
    expect(roundLabel(makeMatch({ round: '' }))).toBeNull()
  })

  it('prefixes league rounds with "kolejka"', () => {
    expect(roundLabel(makeMatch({ matchType: 'League', round: '12' }))).toBe('kolejka 12')
  })

  it('shows the round of other competitions as is', () => {
    expect(roundLabel(makeMatch({ matchType: 'Cup', round: 'Półfinał' }))).toBe('Półfinał')
  })
})

describe('todayIso', () => {
  it('formats the local date with a zero-padded month and day', () => {
    expect(todayIso(new Date(2025, 0, 5, 23, 59))).toBe('2025-01-05')
    expect(todayIso(new Date(2025, 11, 31, 0, 0))).toBe('2025-12-31')
  })

  it('uses the current date by default', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 9, 12, 0))

    expect(todayIso()).toBe('2026-03-09')

    vi.useRealTimers()
  })
})

describe('dateBounds', () => {
  it('allows only today or later for a planned match', () => {
    expect(dateBounds('Planned', '2025-06-15')).toEqual({ min: '2025-06-15' })
  })

  it('allows only today or earlier for a played match', () => {
    expect(dateBounds('Played', '2025-06-15')).toEqual({ max: '2025-06-15' })
  })
})

describe('editDateBounds', () => {
  const today = '2025-06-15'

  it('puts no limits while the date is unchanged, even if it is already out of range', () => {
    const stale = makeMatch({ status: 'Planned', date: '2025-01-10' })

    expect(editDateBounds(stale, '2025-01-10', today)).toEqual({})
  })

  it('applies the rule of the match status once the date is changed', () => {
    const planned = makeMatch({ status: 'Planned', date: '2025-08-01' })
    const played = makeMatch({ status: 'Played', date: '2025-03-01' })

    expect(editDateBounds(planned, '2025-08-02', today)).toEqual({ min: today })
    expect(editDateBounds(played, '2025-03-02', today)).toEqual({ max: today })
  })

  it('puts no limits when there is no match being edited', () => {
    expect(editDateBounds(undefined, '2025-08-02', today)).toEqual({})
  })
})
