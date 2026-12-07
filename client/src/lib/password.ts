const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const DIGITS = '23456789'

function randomIndex(limit: number): number {
  const buffer = new Uint32Array(1)
  crypto.getRandomValues(buffer)
  return buffer[0] % limit
}

function pick(characters: string): string {
  return characters[randomIndex(characters.length)]
}

/** A random password with at least one letter and one digit. Look-alike characters are left out. */
export function generatePassword(length = 10): string {
  const characters = [pick(LETTERS), pick(DIGITS)]
  while (characters.length < length) {
    characters.push(pick(LETTERS + DIGITS))
  }
  for (let i = characters.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1)
    ;[characters[i], characters[j]] = [characters[j], characters[i]]
  }
  return characters.join('')
}

/** The same rule the API enforces. */
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/