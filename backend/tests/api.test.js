// The whole API against a real, empty database. Set TEST_MONGODB_URI to run it.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'

const uri = process.env.TEST_MONGODB_URI
const ORIGIN = 'http://localhost:5173'

describe('API', { skip: !uri && 'TEST_MONGODB_URI is not set' }, () => {
  let base, server, mongoose, models, rating

  before(async () => {
    process.env.MONGODB_URI = uri
    process.env.JWT_SECRET = 'a-test-secret-that-is-long-enough-to-use'
    process.env.FRONTEND_URL = ORIGIN
    mongoose = (await import('mongoose')).default
    const { createApp } = await import('../app.js')
    const { initSandbox } = await import('../judge/sandbox.js')
    models = {
      User: (await import('../models/user.js')).default,
      Contest: (await import('../models/contest.js')).default,
      Submission: (await import('../models/submission.js')).default,
    }
    rating = await import('../services/rating.js')
    await mongoose.connect(uri)
    assert.match(mongoose.connection.name, /test/, 'Use a database with "test" in its name: it is emptied first')
    await mongoose.connection.dropDatabase()
    await initSandbox()
    server = createApp().listen(0)
    await new Promise((resolve) => server.once('listening', resolve))
    base = `http://127.0.0.1:${server.address().port}/api/v1`
  })

  after(async () => {
    server?.close()
    await mongoose?.disconnect()
  })

  /** A browser-like client that keeps its own cookie. */
  const client = () => {
    let cookie = ''
    const call = async (method, path, body, headers = {}) => {
      const res = await fetch(base + path, {
        method,
        headers: { ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(cookie && { cookie }), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      const set = res.headers.getSetCookie()[0]
      if (set) cookie = set.split(';')[0]
      const text = await res.text()
      return { status: res.status, text, ...(text ? JSON.parse(text) : {}) }
    }
    return {
      get: (p) => call('GET', p),
      post: (p, b, h) => call('POST', p, b, h),
      patch: (p, b) => call('PATCH', p, b),
      del: (p) => call('DELETE', p),
    }
  }

  const join = async (username) => {
    const c = client()
    const r = await c.post('/auth/register', { name: `Name ${username}`, username, email: `${username}@example.com`, password: 'correct horse' })
    assert.equal(r.status, 201, r.text)
    c.id = r.data.id
    return c
  }

  const finish = async (c, id) => {
    for (;;) {
      const r = await c.get(`/submission/${id}`)
      if (r.data.status === 'done') return r.data
      await new Promise((resolve) => setTimeout(resolve, 60))
    }
  }

  const SUM = 'print(sum(map(int, input().split())))'
  const PROPOSAL = {
    level: 'Beginner', duration: 60 * 60_000, contestDate: '',
    problems: [{
      title: 'Sum', statement: 'Add two numbers.', tags: ['Maths'], samples: 1,
      testCases: [{ input: '1 2', output: '3' }, { input: '40 2', output: '42' }],
    }],
  }

  let admin, setter, player, contestId, problemId

  test('accounts: names are unique in any letter case and replies hold no hash', async () => {
    admin = await join('admin')
    setter = await join('setter')
    player = await join('player')
    await models.User.updateOne({ username: 'admin' }, { admin: true })

    const again = await client().post('/auth/register', { name: 'Copy', username: 'PLAYER', email: 'new@example.com', password: 'correct horse' })
    assert.equal(again.status, 409)
    const me = await player.get('/auth')
    assert.equal(me.data.username, 'player')
    assert.ok(!me.text.includes('$2'))
  })

  test('login gives the same answer for a wrong password and an unknown name', async () => {
    const wrong = await client().post('/auth/login', { login: 'player', password: 'nope nope' })
    const unknown = await client().post('/auth/login', { login: 'nobody', password: 'nope nope' })
    assert.deepEqual([wrong.status, wrong.message], [401, unknown.message])
    const injected = await client().post('/auth/login', { login: { $gt: '' }, password: { $gt: '' } })
    assert.equal(injected.status, 400)
    assert.equal((await client().post('/auth/login', { login: 'PLAYER@example.com', password: 'correct horse' })).status, 200)
  })

  test('a request from another site is refused', async () => {
    assert.equal((await player.post('/auth/logout', {}, { origin: 'https://other.example' })).status, 403)
    assert.equal((await client().post('/auth/logout', {}, { origin: ORIGIN })).status, 200)
  })

  test('changing the password needs the old one and logs other devices out', async () => {
    const other = client()
    await other.post('/auth/login', { login: 'player', password: 'correct horse' })
    const change = { password: 'new password 1', confirmPassword: 'new password 1' }
    assert.equal((await player.post('/auth/me', change)).status, 400)
    assert.equal((await player.post('/auth/me', { ...change, currentPassword: 'correct horse' })).status, 200)
    assert.equal((await other.get('/auth')).status, 401)
    assert.equal((await player.get('/auth')).status, 200)
    assert.equal((await player.post('/auth/me', { email: 'x@example.com' })).status, 400)
  })

  test('only setters can host, and a wrong role is a 403', async () => {
    assert.equal((await setter.post('/contests', PROPOSAL)).status, 403)
    assert.equal((await player.get('/admin')).status, 403)
    assert.equal((await client().get('/admin')).status, 401)
    assert.equal((await admin.patch(`/admin/users/${setter.id}`, { setter: true })).status, 200)
    const sent = await setter.post('/contests', PROPOSAL)
    assert.equal(sent.status, 201, sent.text)
    contestId = sent.data.id
  })

  test('a contest that is not approved stays secret', async () => {
    assert.equal((await player.get(`/contests/${contestId}`)).status, 404)
    problemId = (await setter.get(`/contests/${contestId}`)).data.problems[0]._id
    assert.equal((await player.get(`/problems/${problemId}`)).status, 404)
    assert.equal((await player.post('/submission', { code: SUM, language: 'py', problem: problemId })).status, 404)
    // A date sent with the proposal must not publish it.
    await setter.post('/contests', { ...PROPOSAL, contestDate: new Date().toISOString() })
    for (const list of ['currentContest', 'pastContests', 'upcomingContests']) {
      assert.deepEqual((await player.get(`/contests/${list}`)).data, [])
    }
  })

  test('an upcoming contest shows its date but not its problems', async () => {
    assert.equal((await admin.post(`/admin/${contestId}`, { date: 'soon' })).status, 400)
    assert.equal((await admin.post(`/admin/${contestId}`, { date: new Date(Date.now() + 3_600_000).toISOString() })).status, 200)
    const seen = await player.get(`/contests/${contestId}`)
    assert.deepEqual([seen.data.state, seen.data.problemCount, seen.data.problems], ['upcoming', 1, []])
    assert.equal((await player.get(`/problems/${problemId}`)).status, 404)
    assert.equal((await admin.del(`/admin/${contestId}`)).status, 404, 'a published contest cannot be deleted')
  })

  test('live: samples are shown, hidden tests are not, and answers are judged', async () => {
    await models.Contest.updateOne({ _id: contestId }, { contestDate: new Date(Date.now() - 10 * 60_000) })
    const problem = await player.get(`/problems/${problemId}`)
    assert.equal(problem.data.samples.length, 1)
    assert.ok(!problem.text.includes('40 2'))

    const samples = await client().post('/submission/run', { code: SUM, language: 'python', problem: problemId })
    assert.equal(samples.data.results[0].verdict, 'Accepted')

    const wrong = await player.post('/submission', { code: 'print(3)', language: 'py', problem: problemId })
    assert.equal((await finish(player, wrong.data._id)).message, 'Wrong answer on test case 2')
    for (let i = 0; i < 3; i++) {
      const right = await player.post('/submission', { code: SUM, language: 'py', problem: problemId })
      assert.equal((await finish(player, right.data._id)).message, 'Accepted')
      assert.equal((await setter.get(`/submission/${right.data._id}`)).status, 404, "nobody reads someone else's code")
    }
    const own = await setter.post('/submission', { code: SUM, language: 'py', problem: problemId })
    await finish(setter, own.data._id)

    const board = await client().get(`/contests/${contestId}/standings`)
    assert.equal(board.data.rows.length, 1, 'the setter is not ranked')
    assert.deepEqual([board.data.rows[0].username, board.data.rows[0].solved, board.data.rows[0].penalty], ['player', 1, 30])
  })

  test('public pages never carry an email address or a password hash', async () => {
    const paths = ['/contests/currentContest', `/contests/${contestId}`, `/contests/${contestId}/standings`,
      '/users/profile/player', '/users/leaderboard', '/problems']
    for (const path of paths) {
      const { status, text } = await client().get(path)
      assert.equal(status, 200, path)
      assert.ok(!/@example\.com|\$2[aby]\$|password/i.test(text), path)
    }
  })

  test('ratings: one solve counts once, and running the job twice changes nothing', async () => {
    await models.Contest.updateOne({ _id: contestId }, { contestDate: new Date(Date.now() - 3 * 3_600_000) })
    await rating.rateFinishedContests()
    await models.Contest.updateOne({ _id: contestId }, { rated: false })
    await rating.rateFinishedContests()
    const { data } = await client().get('/users/leaderboard')
    assert.deepEqual(data.map((r) => [r.username, r.rating, r.solved]), [['player', 45, 1]])
    const { overview, ratingHistory } = (await player.get('/auth/overview')).data
    assert.deepEqual([overview.rating, overview.solvedProblemsCount, ratingHistory.length], [45, 1, 1])
    const [listed] = (await player.get('/problems')).data
    assert.deepEqual([listed.title, listed.solvedBy, listed.progress, listed.tags], ['Sum', 2, 'solved', ['maths']])
  })

  test('the playground takes only known languages', async () => {
    const bad = await client().post('/submission/playground', { code: 'x', language: '../x', input: '' })
    assert.equal(bad.status, 400)
    const ok = await client().post('/submission/playground', { code: 'print(input()[::-1])', language: 'py', input: 'abc' })
    assert.equal(ok.data.stdout, 'cba\n')
  })

  test('shared code: readable by anyone, deleted only by its author', async () => {
    const { data } = await player.post('/codeShare', { code: 'print(1)', language: 'py', description: 'One' })
    const seen = await client().get(`/codeShare/${data.shareId}`)
    assert.deepEqual([seen.data.code, seen.data.author.username, seen.data.views], ['print(1)', 'player', 1])
    assert.ok(!seen.text.includes('@example.com'))
    assert.equal((await setter.del(`/codeShare/${data.shareId}`)).status, 404)
    assert.equal((await player.get('/codeShare/mine')).data.length, 1)
    assert.equal((await player.del(`/codeShare/${data.shareId}`)).status, 200)
    assert.equal((await client().get(`/codeShare/${data.shareId}`)).status, 404)
  })

  test('submissions are paged and filtered', async () => {
    const all = (await player.get('/submission')).data
    assert.equal(all.total, 4)
    assert.ok(all.items.every((s) => s.code === undefined))
    assert.equal((await player.get('/submission?verdict=accepted')).data.total, 3)
    assert.equal((await player.get('/submission?verdict=rejected')).data.total, 1)
  })

  test('odd addresses are a 404 and the sitemap lists the finished problem', async () => {
    for (const path of ['/problems/not-an-id', '/contests/not-an-id', '/nothing', '/users/profile/ghost']) {
      assert.equal((await client().get(path)).status, 404, path)
    }
    const xml = await (await fetch(base.replace('/api/v1', '/sitemap.xml'))).text()
    assert.ok(xml.includes(`${ORIGIN}/problems/${problemId}`))
  })
})
