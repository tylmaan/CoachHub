import { normalizeText } from '@/types/text'

describe('normalizeText', () => {
  it('lower-cases the text', () => {
    expect(normalizeText('Jan NOWAK')).toBe('jan nowak')
  })

  it.each([
    ['Żółć', 'zolc'],
    ['Łukasz', 'lukasz'],
    ['ŁUKASZEWSKI', 'lukaszewski'],
    ['Gąsiorowski', 'gasiorowski'],
    ['Wiśniewski', 'wisniewski'],
    ['Kędzierzawski', 'kedzierzawski'],
    ['Zieliński', 'zielinski'],
  ])('strips Polish letters: %s -> %s', (input, expected) => {
    expect(normalizeText(input)).toBe(expected)
  })

  it.each([
    ['Ødegaard', 'odegaard'],
    ['Đoković', 'dokovic'],
    ['Fernández', 'fernandez'],
    ['Kovačić', 'kovacic'],
  ])('strips other diacritics: %s -> %s', (input, expected) => {
    expect(normalizeText(input)).toBe(expected)
  })

  it('leaves plain text and spaces untouched', () => {
    expect(normalizeText('jan  nowak 7')).toBe('jan  nowak 7')
  })

  it('returns an empty string for an empty string', () => {
    expect(normalizeText('')).toBe('')
  })

  it('makes a search without Polish letters match the original name', () => {
    expect(normalizeText('Łukasz Wójcik').includes(normalizeText('lukasz wojcik'))).toBe(true)
  })
})
