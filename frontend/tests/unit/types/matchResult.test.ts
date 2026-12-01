import { lastResults, outcomeOf } from '../../../src/types/matchResult'
import { makeMatch } from '../../utils/factories'

const played = (id: number, date: string, scoreFor = 1, scoreAgainst = 0) =>
  makeMatch({ id, date, status: 'Played', scoreFor, scoreAgainst })

describe('outcomeOf', () => {
  it.each([
    [2, 1, 'W'],
    [1, 1, 'R'],
    [0, 0, 'R'],
    [0, 3, 'P'],
  ])('maps %i:%i to %s', (scoreFor, scoreAgainst, expected) => {
    expect(outcomeOf(scoreFor, scoreAgainst)).toBe(expected)
  })
})

describe('lastResults', () => {
  it('returns the played matches, newest first', () => {
    const matches = [played(1, '2025-05-01'), played(2, '2025-06-01'), played(3, '2025-05-15')]

    expect(lastResults(matches, 5).map((m) => m.id)).toEqual([2, 3, 1])
  })

  it('breaks a tie on the date with the higher id', () => {
    const matches = [played(1, '2025-05-01'), played(7, '2025-05-01'), played(4, '2025-05-01')]

    expect(lastResults(matches, 5).map((m) => m.id)).toEqual([7, 4, 1])
  })

  it('keeps only the requested number of matches', () => {
    const matches = [1, 2, 3, 4, 5, 6].map((n) => played(n, `2025-05-0${n}`))

    expect(lastResults(matches, 3).map((m) => m.id)).toEqual([6, 5, 4])
  })

  it('skips planned matches and played ones without a score', () => {
    const matches = [
      played(1, '2025-05-01'),
      makeMatch({ id: 2, date: '2025-06-01', status: 'Planned' }),
      makeMatch({ id: 3, date: '2025-06-02', status: 'Played', scoreFor: null, scoreAgainst: null }),
      makeMatch({ id: 4, date: '2025-06-03', status: 'Played', scoreFor: 1, scoreAgainst: null }),
    ]

    expect(lastResults(matches, 5).map((m) => m.id)).toEqual([1])
  })

  it('counts a 0:0 draw as a result', () => {
    expect(lastResults([played(1, '2025-05-01', 0, 0)], 5)).toHaveLength(1)
  })

  it('returns nothing for no matches and does not reorder its input', () => {
    expect(lastResults([], 5)).toEqual([])

    const matches = [played(1, '2025-05-01'), played(2, '2025-06-01')]
    lastResults(matches, 5)
    expect(matches.map((m) => m.id)).toEqual([1, 2])
  })
})
