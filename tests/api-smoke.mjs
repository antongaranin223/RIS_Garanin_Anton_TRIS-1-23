// Только для тестовой базы. Сценарий создаёт и закрывает одну заявку.
import assert from 'node:assert/strict'

const base = process.argv[2]
assert(base, 'Укажите URL API или Vite')
const orders = '/work-orders'
let checks = 0

async function request(path, token, expected = 200, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(base + '/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: JSON.stringify(body),
  })
  assert.equal(response.status, expected, method + ' ' + path + ' → ' + response.status)
  checks++
  if (expected === 201) assert(response.headers.get('location'))
  return response.json()
}

async function login(login) {
  const { token, user } = await request('/auth/login', null, 200, { login, password: 'Toir-2026!' })
  assert.equal(user.login, login)
  assert(token)
  return token
}

await request(orders, null, 401)
await request('/auth/login', null, 401, { login: 'ivanov', password: 'wrong' })
const [author, mechanic, fitter, other, chief, second] = await Promise.all(
  ['ivanov', 'kuznetsov', 'petrov', 'sidorov', 'orlov', 'smirnov'].map(login),
)
assert.equal((await request('/auth/me', author)).id, 1)
assert.equal((await request('/equipment', chief)).length, 12)
const fitters = await request('/users?role=Fitter', mechanic)
assert.equal(fitters.length, 2)
assert(fitters.every((u) => u.role === 'Fitter' && !u.passwordHash))
await request('/users', fitter, 403)
await request('/users?role=invalid', mechanic, 400)
await request(orders + '?status=invalid', author, 400)
await request(orders + '?equipmentId=abc', author, 400)
await request(orders + '?mine=abc', author, 400)
const body = { title: 'Проверка API', description: 'Проверка назначения и ремонта', equipmentId: 3 }
await request(orders, chief, 403, body)
await request(orders, author, 400, { ...body, equipmentId: 99999 })
const created = await request(orders, author, 201, body)
const path = orders + '/' + created.id
function details(row) {
  assert.equal(row.createdBy.id, 1)
  assert(row.createdBy.fullName)
  assert.equal(row.equipment.inventoryNumber, 'ИНВ-04512')
  assert(row.equipment.areaName)
  assert.equal(row.id, created.id)
}
details(created)
details(await request(path, author))
await request(path + '/status', second, 403, { status: 'Cancelled' }, 'PATCH')
const assign = { assigneeUserId: 5 }
await request(path + '/assignee', author, 403, assign, 'PATCH')
const assigned = await request(path + '/assignee', mechanic, 200, assign, 'PATCH')
details(assigned)
assert.equal(assigned.assignee.id, 5)
const query = orders + '?equipmentId=3&status=New&mine=true'
const rows = await request(query, fitter)
assert(rows.every((w) => w.assigneeUserId === 5 && w.status === 'New' && w.equipmentId === 3))
details(rows.find((w) => w.id === created.id))
for (const [url, token] of [[query, other], [orders + '?equipmentId=7', fitter]]) {
  assert(!(await request(url, token)).some((w) => w.id === created.id))
}
const change = (token, status, code) => request(path + '/status', token, code, { status }, 'PATCH')
await change(other, 'InProgress', 403)
await change(fitter, 'Closed', 409)
details(await change(fitter, 'InProgress', 200))
assert(!(await request(query, fitter)).some((w) => w.id === created.id))
assert.equal((await change(fitter, 'Closed', 200)).status, 'Closed')
assert((await request(orders, chief)).some((w) => w.id === created.id))
console.log(base, checks, 'HTTP checks passed')
