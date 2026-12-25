import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeStandings, ratingChange } from '../services/standings.js'

const start = new Date('2026-01-01T10:00:00Z')
const send = (submittedBy, problem, minute, message) => ({
  submittedBy, problem, message, status: 'done', submittedAt: new Date(start.getTime() + minute * 60_000),
})
const board = (submissions) => computeStandings({ contestDate: start, problemIds: ['a', 'b'], submissions })

test('more solved problems win, whatever the time', () => {
  const rows = board([send('slow', 'a', 90, 'Accepted'), send('slow', 'b', 100, 'Accepted'), send('fast', 'a', 1, 'Accepted')])
  assert.deepEqual(rows.map((r) => [r.user, r.rank, r.solved]), [['slow', 1, 2], ['fast', 2, 1]])
})

test('each wrong try before the solve adds 20 minutes, and compile errors are free', () => {
  const [row] = board([
    send('u', 'a', 5, 'Wrong answer on test case 1'),
    send('u', 'a', 6, 'Compilation Error'),
    send('u', 'a', 7, 'Time limit exceeded on test case 2'),
    send('u', 'a', 10, 'Accepted'),
  ])
  assert.equal(row.penalty, 50)
})

test('wrong tries on a problem that was never solved add no time', () => {
  const [row] = board([send('u', 'a', 5, 'Wrong answer on test case 1'), send('u', 'b', 9, 'Accepted')])
  assert.equal(row.penalty, 9)
})

test('sending an accepted answer again changes nothing', () => {
  const once = board([send('u', 'a', 5, 'Accepted')])
  const again = board([send('u', 'a', 5, 'Accepted'), send('u', 'a', 6, 'Accepted'), send('u', 'a', 7, 'Accepted')])
  assert.deepEqual(again, once)
  assert.equal(ratingChange(again[0]), 50)
})

test('wrong tries cost 5 points each and unknown problems are ignored', () => {
  const [row] = board([
    send('u', 'a', 1, 'Wrong answer on test case 1'), send('u', 'a', 2, 'Accepted'),
    send('u', 'b', 3, 'Runtime Error on test case 1'), send('u', 'other', 4, 'Accepted'),
  ])
  assert.equal(ratingChange(row), 40)
})

test('only the first person to solve a problem is marked', () => {
  const rows = board([send('x', 'a', 3, 'Accepted'), send('y', 'a', 4, 'Accepted')])
  assert.deepEqual(rows.map((r) => r.cells.a.first), [true, false])
})

test('equal results share a rank', () => {
  const rows = board([send('x', 'a', 3, 'Accepted'), send('y', 'a', 3, 'Accepted'), send('z', 'a', 9, 'Accepted')])
  assert.deepEqual(rows.map((r) => r.rank), [1, 1, 3])
})
