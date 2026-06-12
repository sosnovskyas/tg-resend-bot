export function keywordMatch(text, keywords) {
  if (!text) return keywords.length === 0;
  if (keywords.length === 0) return true;

  const lowerText = text.toLowerCase();
  return keywords.some(keyword => lowerText.includes(keyword));
}

export function isImageMessage(message) {
  return message.photo !== undefined;
}

export function shouldForward(message, config) {
  const isImage = isImageMessage(message);

  if (isImage && !config.forwardImages) {
    return false;
  }

  const text = message.text || message.caption || '';
  if (!keywordMatch(text, config.keywords)) {
    return false;
  }

  return true;
}