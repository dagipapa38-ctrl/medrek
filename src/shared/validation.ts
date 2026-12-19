export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidEthiopianPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(\+251|0)(9|7)\d{8}$/.test(cleaned);
}

export function validateTransactionReference(ref: string): { valid: boolean; error?: string } {
  const cleaned = ref.trim().toUpperCase();
  if (cleaned.length < 6 || cleaned.length > 40) {
    return { valid: false, error: 'Transaction reference must be between 6 and 40 characters.' };
  }
  if (!/^[A-Z0-9_-]+$/.test(cleaned)) {
    return { valid: false, error: 'Transaction reference may only contain letters, numbers, hyphens, and underscores.' };
  }
  return { valid: true };
}

export function validateCampaignWindow(deadlineIso: string, now: Date = new Date()): { valid: boolean; error?: string } {
  const deadline = new Date(deadlineIso);
  if (Number.isNaN(deadline.getTime())) {
    return { valid: false, error: 'Invalid application deadline date.' };
  }
  if (deadline.getTime() < now.getTime()) {
    return { valid: false, error: 'Application deadline has already passed.' };
  }
  return { valid: true };
}

export function validateReviewRatings(ratings: number[]): boolean {
  return ratings.length === 5 && ratings.every((r) => Number.isFinite(r) && r >= 1 && r <= 5);
}
