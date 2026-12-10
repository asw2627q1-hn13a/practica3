/**
 * "1 punt" / "3 punts": the number followed by the singular or the plural form.
 *
 * @param {number} n
 * @param {string} singular
 * @param {string} plural
 */
export const plural = (n, singular, plural) => (n === 1 ? `1 ${singular}` : `${n} ${plural}`)
