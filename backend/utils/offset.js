/** The viewer's UTC offset in minutes, from ?utcOffset=360 */
export const offsetFrom = (req) => {
  const n = Number(req.query.utcOffset)
  return Number.isInteger(n) && Math.abs(n) <= 14 * 60 ? n : 0
}
