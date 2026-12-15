/** "Mobile App" gives MA and "Website" gives WEB. Empty when the name has no usable letters. */
export function suggestPrefix(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  const prefix = words.length > 1 ? words.map((word) => word[0]).join('') : (words[0] ?? '').slice(0, 3);
  return prefix.replace(/^\d+/, '').slice(0, 10);
}

/** Accepts a whole invitation link or only its last part. */
export function invitationTokenFrom(input: string): string | null {
  const text = input.trim();
  const token = text.match(/\/invite\/([^/?#]+)/)?.[1] ?? text;
  return /^[A-Za-z0-9_-]+$/.test(token) ? token : null;
}
