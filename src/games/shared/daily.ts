/** Deterministic seed for "today" in the player's local time zone (YYYYMMDD). */
export function dailySeed(date = new Date()): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

export function dailyLabel(date = new Date()): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
