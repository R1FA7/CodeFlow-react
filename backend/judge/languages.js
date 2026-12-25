import path from 'path'

const isWindows = process.platform === 'win32'
const exe = isWindows ? 'main.exe' : 'main'

const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

// javac wants the file named after its public class.
const javaClass = (code) => {
  const clean = stripComments(code)
  const name =
    clean.match(/public\s+(?:final\s+|abstract\s+)*class\s+([A-Za-z_$][\w$]*)/) ||
    clean.match(/class\s+([A-Za-z_$][\w$]*)/)
  return name?.[1]
}

/**
 * timeFactor gives slower runtimes a fair limit.
 * addressSpace is false where the runtime reserves far more memory than it
 * uses, so its own heap flag sets the limit instead.
 */
export const LANGUAGES = {
  cpp: {
    label: 'C++17',
    timeFactor: 1,
    addressSpace: true,
    prepare: () => ({
      file: 'main.cpp',
      compile: ['g++', '-O2', '-std=c++17', '-pipe', 'main.cpp', '-o', exe],
      run: (dir) => [path.join(dir, exe)],
    }),
  },
  java: {
    label: 'Java',
    timeFactor: 2.5,
    addressSpace: false,
    prepare: (code) => {
      const name = javaClass(code)
      if (!name) return { error: 'No class found. Put your code in a class with a main method.' }
      return {
        file: `${name}.java`,
        compile: ['javac', '-J-Xmx256m', '-encoding', 'UTF-8', `${name}.java`],
        run: () => ['java', '-Xmx256m', '-Xss64m', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-cp', '.', name],
      }
    },
  },
  py: {
    label: 'Python 3',
    timeFactor: 3,
    addressSpace: true,
    prepare: () => ({
      file: 'main.py',
      run: () => [isWindows ? 'py' : 'python3', '-B', 'main.py'],
    }),
  },
  js: {
    label: 'JavaScript',
    timeFactor: 2,
    addressSpace: false,
    prepare: () => ({
      file: 'main.js',
      run: () => [process.execPath, '--max-old-space-size=256', 'main.js'],
    }),
  },
}

const ALIASES = { javascript: 'js', python: 'py', 'c++': 'cpp' }

export const LANGUAGE_INPUTS = [...Object.keys(LANGUAGES), ...Object.keys(ALIASES)]

export const normalizeLanguage = (language) => ALIASES[language] || language
