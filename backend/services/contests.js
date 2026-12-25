export const contestName = ({ level, round }) => `Codeflow ${level} Contest ${round}`

export const endOf = (contest) => new Date(contest.contestDate).getTime() + contest.duration

/** pending (waiting for an admin), upcoming, live or past */
export const contestState = (contest, now = Date.now()) => {
  if (!contest?.published || !contest.contestDate) return 'pending'
  if (new Date(contest.contestDate).getTime() > now) return 'upcoming'
  return endOf(contest) > now ? 'live' : 'past'
}

/** Problems stay secret until the contest starts, except for its setter and admins. */
export const canSeeProblems = (contest, user) => {
  if (['live', 'past'].includes(contestState(contest))) return true
  if (!user || !contest) return false
  const setter = contest.setter?._id ?? contest.setter
  return user.admin || setter?.toString() === user.id
}

/** Its setter knows the tests, so their submissions never count in the contest. */
export const isOwnContest = (contest, user) =>
  (contest?.setter?._id ?? contest?.setter)?.toString() === user?.id
