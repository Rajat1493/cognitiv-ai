const effectiveDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

/**
 * Returns the current date and time as a formatted string in 'en-GB' locale,
 * with the format: 'DDMMMYYYY HHMMSS'.
 * // Example output: "09JUN2024 142530"
 */
export const getEffectiveDate = (): string => {
  const now = new Date();
  const parts = effectiveDateFormatter.formatToParts(now);
  const getPart = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  const day = getPart('day');
  const month = getPart('month');
  const year = getPart('year');
  const hour = getPart('hour');
  const minute = getPart('minute');
  const second = getPart('second');

  return `${day}${month}${year} ${hour}${minute}${second}`.toUpperCase();
};
