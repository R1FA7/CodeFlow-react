const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Matches a whole name in any letter case, so "Rafi" and "rafi" can't be two people. */
export const matchName = (text) => new RegExp(`^${escape(text)}$`, 'i')

export const contains = (text) => new RegExp(escape(text), 'i')
