import { clsx, type ClassValue } from "clsx";

/**
 * Composes conditional class names cleanly without nested string ternaries.
 */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

/**
 * Formats a count with grammar-accurate singular/plural noun and locale grouping.
 */
export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`
): string {
  return `${count.toLocaleString()} ${count === 1 ? singular : plural}`;
}
