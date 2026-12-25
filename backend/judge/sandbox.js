import { spawn } from 'child_process'
import { chown, mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { env } from '../config/env.js'

/**
 * Submitted code is hostile until proven otherwise. The strongest wall this
 * machine offers is picked once at start-up:
 *
 *   bwrap     own filesystem view, no network, own processes (needs bubblewrap)
 *   unshare   no network, own processes, its own user id (needs root and namespaces)
 *   user      its own user id, so it can't read the server's memory or 0600 files (needs root)
 *   limits    CPU, memory and file size limits only. Not safe for strangers.
 *
 * In every mode the program gets an empty environment, never the server's.
 */

const MB = 1024 * 1024
const FIRST_UID = 61000
const APP_DIR = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const NODE_PREFIX = path.dirname(path.dirname(process.execPath))

let mode = 'limits'
let hasPrlimit = false

const childEnv = (dir) => {
  const base = { PATH: process.env.PATH, HOME: dir, TMPDIR: dir, LANG: 'C.UTF-8' }
  if (process.platform === 'win32') {
    base.SystemRoot = process.env.SystemRoot
    base.TEMP = base.TMP = dir
  }
  return base
}

const asUser = (uid) => [
  'setpriv', `--reuid=${uid}`, `--regid=${uid}`, '--clear-groups', '--no-new-privs',
]

const wrap = (command, { dir, uid, limits }) => {
  const limited = hasPrlimit
    ? ['prlimit', ...limits, ...(mode === 'limits' ? [] : ['--nproc=128']), '--', ...command]
    : command

  if (mode === 'bwrap') {
    const roots = ['/usr', '/bin', '/lib', '/lib32', '/lib64', '/etc/alternatives', '/etc/ld.so.cache',
      '/etc/java', NODE_PREFIX, process.env.JAVA_HOME].filter((p) => p && p !== '/')
    return [
      'bwrap', '--unshare-all', '--die-with-parent', '--new-session', '--cap-drop', 'ALL',
      ...roots.flatMap((p) => ['--ro-bind-try', p, p]),
      '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp',
      '--bind', dir, dir, '--chdir', dir,
      ...limited,
    ]
  }
  if (mode === 'unshare') {
    // Hide the app's own folder (and its .env) behind an empty one first.
    return [
      'unshare', '--net', '--ipc', '--pid', '--fork', '--mount-proc', '--kill-child=KILL', '--',
      'sh', '-c', 'mount -t tmpfs -o size=4k tmpfs "$0" && exec "$@"', APP_DIR,
      ...asUser(uid), '--pdeathsig=KILL', ...limited,
    ]
  }
  if (mode === 'user') return [...asUser(uid), ...limited]
  return limited
}

const exec = (argv, { cwd, input = '', timeoutMs, maxOutput, env: vars }) =>
  new Promise((resolve) => {
    const started = process.hrtime.bigint()
    const out = []
    const err = []
    let outSize = 0
    let errSize = 0
    let timedOut = false
    let tooMuchOutput = false
    let settled = false

    const child = spawn(argv[0], argv.slice(1), {
      cwd,
      env: vars,
      detached: process.platform !== 'win32', // its own group, so the whole tree can be killed
      windowsHide: true,
    })

    const kill = () => {
      try {
        if (process.platform === 'win32') child.kill('SIGKILL')
        else process.kill(-child.pid, 'SIGKILL')
      } catch {
        // already gone
      }
    }

    const timer = setTimeout(() => {
      timedOut = true
      kill()
    }, timeoutMs)

    const finish = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({
        exitCode: null,
        signal: null,
        timedOut,
        tooMuchOutput,
        timeMs: Math.round(Number(process.hrtime.bigint() - started) / 1e6),
        stdout: Buffer.concat(out).toString('utf8'),
        stderr: Buffer.concat(err).toString('utf8'),
        ...result,
      })
    }

    child.stdout.on('data', (chunk) => {
      outSize += chunk.length
      if (outSize > maxOutput) {
        if (!tooMuchOutput) out.push(chunk.subarray(0, chunk.length - (outSize - maxOutput)))
        tooMuchOutput = true
        return kill()
      }
      out.push(chunk)
    })
    child.stderr.on('data', (chunk) => {
      if (errSize < 64 * 1024) err.push(chunk)
      errSize += chunk.length
      if (errSize > 4 * MB) kill()
    })
    // A program that exits without reading its input closes the pipe early.
    child.stdin.on('error', () => {})
    child.stdin.end(input)

    child.on('error', (error) => finish({ missing: error.code === 'ENOENT', stderr: error.message }))
    // A stray background process can hold the pipes open, so don't wait on them for long.
    child.on('exit', (exitCode, signal) => {
      kill()
      setTimeout(() => finish({ exitCode, signal }), 250).unref()
    })
    child.on('close', (exitCode, signal) => finish({ exitCode, signal }))
  })

const probe = async (argv) => {
  const r = await exec(argv, { cwd: tmpdir(), timeoutMs: 5000, maxOutput: 1024, env: childEnv(tmpdir()) })
  return r.exitCode === 0
}

export const initSandbox = async () => {
  const isRoot = process.getuid?.() === 0
  hasPrlimit = await probe(['prlimit', '--core=0', '--', 'true'])

  if (await probe(['bwrap', '--unshare-all', '--ro-bind', '/', '/', '--proc', '/proc', 'true'])) mode = 'bwrap'
  else if (isRoot && (await probe(['unshare', '--net', '--ipc', '--pid', '--fork', '--mount-proc', ...asUser(FIRST_UID), 'true']))) mode = 'unshare'
  else if (isRoot && (await probe([...asUser(FIRST_UID), 'true']))) mode = 'user'
  else mode = 'limits'

  const { enabled } = judgeStatus()
  console.log(`Judge isolation: ${mode}${enabled ? '' : ' (judge switched off)'}`)
  if (!enabled) {
    console.warn(
      'This server cannot isolate submitted code, so the judge is off. ' +
        'Deploy with the Dockerfile, or set JUDGE_ALLOW_UNSAFE=true if everyone who can log in is trusted.'
    )
  }
  return mode
}

export const judgeStatus = () => ({
  mode,
  enabled: mode !== 'limits' || !env.isProd || env.judge.allowUnsafe,
})

/** Gives `job` an empty private folder and a `run` function, and cleans both up afterwards. */
export const withBox = async (slot, job) => {
  const uid = FIRST_UID + slot
  const ownUser = mode === 'unshare' || mode === 'user'
  const dir = await mkdtemp(path.join(tmpdir(), 'codeflow-'))
  if (ownUser) await chown(dir, uid, uid)

  const run = (command, { input, timeoutMs, memoryMb = 512, addressSpace = true, maxOutput = 4 * MB }) => {
    const limits = [
      '--core=0',
      '--nofile=256',
      `--fsize=${64 * MB}`,
      `--cpu=${Math.ceil(timeoutMs / 1000) + 1}`,
      ...(addressSpace ? [`--as=${memoryMb * MB}`] : []),
    ]
    return exec(wrap(command, { dir, uid, limits }), {
      cwd: dir, input, timeoutMs, maxOutput, env: childEnv(dir),
    })
  }

  try {
    return await job({ dir, run })
  } finally {
    // Catch anything that slipped out of the process group. The slot's user id is ours alone.
    if (ownUser) {
      await exec([...asUser(uid), 'sh', '-c', 'kill -KILL -1'], {
        cwd: '/', timeoutMs: 2000, maxOutput: 1024, env: childEnv('/'),
      })
    }
    await rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}
