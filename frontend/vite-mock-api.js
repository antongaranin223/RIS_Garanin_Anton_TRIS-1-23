// Только dev-сервер Vite. После перезапуска заявки и сеансы сбрасываются.
import { randomUUID } from 'node:crypto'
import { equipment, users } from './src/api/mockReference.js'
import { invalid, mockCreate, mockList, mockOrder, problem } from './src/api/mockWorkOrders.js'

const sessions = new Map()
const ok = (data) => ({ status: 200, data })

function login({ login, password }) {
  if (typeof login !== 'string' || !login.trim() || login.length > 40)
    return invalid('login', 'Укажите логин до 40 символов')
  if (typeof password !== 'string' || !password.trim() || password.length > 100)
    return invalid('password', 'Укажите пароль до 100 символов')
  const user = users.find((u) => u.login === login.trim())
  if (!user || password !== 'Toir-2026!') return problem(401, 'Неверный логин или пароль')
  const token = randomUUID()
  const expiresAt = new Date(Date.now() + 8 * 3600000)
  sessions.set(token, { user, expiresAt })
  return ok({ token, expiresAt, user })
}

function dispatch({ pathname, searchParams }, { method, headers }, body) {
  if (headers['x-mock-force-500'] === '1') return problem(500, 'Учебный сбой')
  if (!body) return problem(400, 'Некорректный JSON')
  const unsupported = problem(405, 'Метод не поддерживается')
  if (pathname === '/api/auth/login') return method === 'POST' ? login(body) : unsupported

  const token = /^Bearer (.+)$/i.exec(headers.authorization)?.[1]
  const session = sessions.get(token)
  if (!session || session.expiresAt <= Date.now()) {
    sessions.delete(token)
    return problem(401, 'Войдите в систему')
  }
  const { user } = session
  if (pathname === '/api/auth/me') return method === 'GET' ? ok(user) : unsupported
  if (pathname === '/api/equipment') return method === 'GET' ? ok(equipment) : unsupported
  if (pathname === '/api/users') {
    if (method !== 'GET') return unsupported
    if (user.role !== 'Mechanic') return problem(403, 'Нет прав на просмотр пользователей')
    const role = searchParams.get('role')
    if (role && !users.some((u) => u.role === role)) return invalid('role', 'Неизвестная роль')
    return ok(users.filter((u) => !role || u.role === role)
      .map(({ id, fullName, role }) => ({ id, fullName, role }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru')))
  }
  if (pathname === PATH) {
    if (method === 'GET') return mockList(searchParams, user, headers['x-mock-empty'] === '1')
    if (method === 'POST') return mockCreate(body, user)
    return unsupported
  }
  const match = /^\/api\/work-orders\/(\d+)(?:\/(assignee|status))?$/.exec(pathname)
  if (!match) return problem(404, 'Адрес не найден')
  const [, id, action] = match
  if (method !== (action ? 'PATCH' : 'GET')) return unsupported
  return mockOrder(Number(id), action, body, user)
}

const PATH = '/api/work-orders'

function readJsonBody(req) {
  return new Promise((resolve) => {
    req.setEncoding('utf8')
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        resolve(null) // не JSON — mock ответит 400
      }
    })
  })
}

function send(res, { status, data }, extraHeaders = {}) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value)
  res.end(JSON.stringify(data))
}

export function mockApiPlugin() {
  return {
    name: 'toir-mock-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost')
        if (!url.pathname.startsWith('/api/')) return next()
        const body = ['POST', 'PATCH'].includes(req.method) ? await readJsonBody(req) : {}
        await new Promise((resolve) => setTimeout(resolve, 500))
        const result = dispatch(url, req, body)
        const headers = result.status === 201 ? { Location: `${PATH}/${result.data.id}` } : {}
        return send(res, result, headers)
      })
    },
  }
}
