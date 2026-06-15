export function keywordMatch(text: string | null, keywords: string[]): boolean {
  if (keywords.length === 0) return true;
  if (!text) return false;
  const lower = text.toLowerCase();
  return keywords.some(k => lower.includes(k));
}

export function isImageMessage(message: any): boolean {
  return !!message.photo;
}

export function shouldForward(message: any, keywords: string[], forwardImages: boolean): boolean {
  if (isImageMessage(message) && !forwardImages) return false;
  const text = message.text || message.caption || null;
  return keywordMatch(text, keywords);
}