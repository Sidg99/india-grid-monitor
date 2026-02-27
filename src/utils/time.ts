/**
 * IST time helpers — all formatting is done relative to UTC+5:30,
 * regardless of the browser's local timezone.
 *
 * Why this matters:
 *  - Electricity Maps returns UTC ISO timestamps ("...Z") — must shift to IST before labelling.
 *  - Open-Meteo returns local-time strings ("YYYY-MM-DDTHH:mm", no timezone suffix) when
 *    timezone=Asia/Kolkata is requested — must be parsed as IST, not browser-local.
 *  - The history/forecast join in mapToSnapshot.ts matches on HH:mm strings; both sides
 *    must use the same timezone or the join silently produces wrong results.
 */

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000; // 5 h 30 min in milliseconds

/** Format a UTC timestamp (ms) as "HH:mm" in IST. */
export function utcToISTHHMM(utcMs: number): string {
  const d = new Date(utcMs + IST_OFFSET_MS);
  return (
    String(d.getUTCHours()).padStart(2, '0') +
    ':' +
    String(d.getUTCMinutes()).padStart(2, '0')
  );
}

/**
 * Parse an Open-Meteo time string to a UTC timestamp (ms).
 *
 * Open-Meteo returns strings like "2026-02-27T14:00" (no tz suffix) when
 * timezone=Asia/Kolkata is set. new Date("...T14:00") is treated as LOCAL
 * browser time — wrong outside IST. Appending +05:30 forces correct parsing.
 */
export function istStringToUTCMs(istString: string): number {
  return new Date(`${istString}+05:30`).getTime();
}

/** IST hour (0–23) for a UTC timestamp (ms). */
export function getISTHour(utcMs: number): number {
  return new Date(utcMs + IST_OFFSET_MS).getUTCHours();
}

/** IST minute (0–59) for a UTC timestamp (ms). */
export function getISTMinute(utcMs: number): number {
  return new Date(utcMs + IST_OFFSET_MS).getUTCMinutes();
}
