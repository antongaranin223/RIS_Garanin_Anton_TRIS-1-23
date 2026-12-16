import { equipment, users } from './mockReference.js'

const statuses = ['New', 'InProgress', 'Closed', 'Cancelled']
const equipmentIds = new Set(equipment.map((item) => item.id))

export function problem(status, title, errors) {
  return { status, data: { status, title, errors } }
}

export function invalid(field, message) {
  return problem(400, 'Ошибка проверки полей', { [field]: [message] })
}

function shortUser(id) {
  const user = users.find((item) => item.id === id)
  return user ? { id, fullName: user.fullName } : null
}

function details(order) {
  const { id, name, inventoryNumber, areaName } = equipment.find((e) => e.id === order.equipmentId)
  return {
    ...order,
    equipment: { id, name, inventoryNumber, areaName },
    createdBy: shortUser(order.createdByUserId),
    assignee: shortUser(order.assigneeUserId),
  }
}

const workOrders = [
  {
    id: 1,
    number: 'ЗР-2026-0001',
    title: 'Не включается шпиндель',
    equipmentId: 3,
    description: 'После смены инструмента шпиндель не стартует, на пульте ошибка E-12. Станок остановлен.',
    status: 'New',
    assigneeUserId: null,
  },
  {
    id: 2,
    number: 'ЗР-2026-0002',
    title: 'Течь масла из гидроцилиндра пресса',
    equipmentId: 7,
    description: 'Под прессом лужа масла, давление в гидросистеме падает через 10 минут работы.',
    status: 'InProgress',
    assigneeUserId: 5,
  },
  {
    id: 3,
    number: 'ЗР-2026-0003',
    title: 'Плановое ТО компрессора',
    equipmentId: 12,
    description: 'Замена масла и фильтров по наработке 2000 часов.',
    status: 'Closed',
    assigneeUserId: 6,
  },
].reverse().map((order) => {
  const date = new Date(Date.UTC(2026, 0, order.id)).toISOString()
  return { ...order, createdByUserId: 1, createdAt: date, updatedAt: date }
})

let nextId = 4

// Номер ЗР-ГГГГ-NNNN ставит «сервер», а не страница.
function makeNumber(id) {
  return `ЗР-${new Date().getFullYear()}-${String(id).padStart(4, '0')}`
}

// Те же правила, что на клиенте, плюс проверка, что оборудование есть в справочнике.
function validate(body) {
  const errors = {}
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  if (title.length < 5 || title.length > 80) {
    errors.title = ['Заголовок должен содержать от 5 до 80 символов']
  }
  if (!Number.isInteger(body.equipmentId) || body.equipmentId <= 0) {
    errors.equipmentId = ['Номер оборудования — целое число больше 0']
  } else if (!equipmentIds.has(body.equipmentId)) {
    errors.equipmentId = ['Оборудование с таким id не найдено']
  }
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  if (description.length < 10 || description.length > 500) {
    errors.description = ['Описание должно содержать от 10 до 500 символов']
  }
  return errors
}

export function mockList(query, user, empty) {
  const status = query.get('status')?.trim()
  const equipmentId = query.get('equipmentId')?.trim()
  const mine = query.get('mine')?.toLowerCase()
  if (status && !statuses.includes(status)) return invalid('status', 'Неизвестный статус')
  if (equipmentId && (!/^[+-]?\d+$/.test(equipmentId) || +equipmentId > 2147483647 || +equipmentId < -2147483648))
    return invalid('equipmentId', 'Укажите целое число')
  if (mine != null && !['true', 'false'].includes(mine)) return invalid('mine', 'Укажите true или false')
  const rows = empty ? [] : workOrders.filter((w) =>
    (!status || w.status === status) &&
    (!equipmentId || w.equipmentId === Number(equipmentId)) &&
    (mine !== 'true' || w.assigneeUserId === user.id))
  return { status: 200, data: rows.map(details) }
}

export function mockCreate(body, user) {
  if (!['Foreman', 'Mechanic'].includes(user.role)) return problem(403, 'Нет прав на создание заявки')
  const errors = validate(body)
  if (Object.keys(errors).length) return problem(400, 'Ошибка проверки полей', errors)

  const id = nextId++
  const now = new Date().toISOString()
  const order = {
    id, number: makeNumber(id), status: 'New',
    title: body.title.trim(), description: body.description.trim(),
    equipmentId: body.equipmentId, createdByUserId: user.id, assigneeUserId: null,
    createdAt: now, updatedAt: now,
  }
  workOrders.unshift(order)
  return { status: 201, data: details(order) }
}

function changeStatus(order, status, user) {
  if (!statuses.includes(status)) return invalid('status', 'Неизвестный статус')
  const denied = problem(403, 'Нет прав на изменение этой заявки')
  if (order.status === 'New' && status === 'Cancelled') {
    if (user.role !== 'Mechanic' && !(user.role === 'Foreman' && user.id === order.createdByUserId))
      return denied
  } else if ((order.status === 'New' && status === 'InProgress') ||
             (order.status === 'InProgress' && status === 'Closed')) {
    if (user.role !== 'Fitter') return denied
    if (!order.assigneeUserId) return problem(409, 'Исполнитель не назначен')
    if (order.assigneeUserId !== user.id) return denied
  } else {
    return problem(409, 'Недопустимый переход статуса')
  }
  order.status = status
}

export function mockOrder(id, action, body, user) {
  if (action === 'assignee' && user.role !== 'Mechanic') return problem(403, 'Нет прав на назначение')
  const order = workOrders.find((w) => w.id === id)
  if (!order) return problem(404, 'Заявка не найдена')
  if (action === 'assignee') {
    if (!users.some((u) => u.id === body.assigneeUserId && u.role === 'Fitter'))
      return invalid('assigneeUserId', 'Выберите слесаря')
    if (order.status !== 'New') return problem(409, 'Назначить исполнителя можно только новой заявке')
    order.assigneeUserId = body.assigneeUserId
  } else if (action === 'status') {
    const error = changeStatus(order, body.status, user)
    if (error) return error
  }
  if (action) order.updatedAt = new Date().toISOString()
  return { status: 200, data: details(order) }
}
