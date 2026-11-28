const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

/**
 * A phone is eight digits or more from a "+" (dots allowed), a 370, an 8 or a 0, as Lithuanian numbers start, or a
 * mobile as 8.6XX.XXXXX or bare 6XX XXXXX; a year, a mileage, a price or a dotted date reads otherwise and stays.
 */
const PHONE = new RegExp(
  [
    String.raw`\+\d(?:[\s.()-]{0,2}\d){7,14}\b`,
    String.raw`\(?\b(?:370|[08])(?:[\s()-]{0,2}\d){7,14}\b`,
    String.raw`\b8\.6\d{2}\.\d{5}\b`,
    String.raw`\b6\d{2}[\s-]?\d{5}\b`,
  ].join('|'),
  'g',
)

/** Text people wrote on the site, with the phones and e-mail addresses they put in it removed. */
export function withoutContacts(text: string): string {
  return text.replace(EMAIL, '[email removed]').replace(PHONE, '[phone removed]')
}
