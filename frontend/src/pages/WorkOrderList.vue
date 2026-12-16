<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WorkOrderTable from '../components/WorkOrderTable.vue'
import { workOrders } from '../workOrdersStore.js'
import {
  assignWorkOrder,
  changeWorkOrderStatus,
  errorMessage,
  getWorkOrders,
} from '../api/workOrders.js'
import { getFitters } from '../api/reference.js'
import { currentUser } from '../api/session.js'

// Одно состояние экрана вместо трёх флагов: 'loading' | 'empty' | 'data' | 'error'.
const screen = ref('loading')
const errorText = ref('')

const fitters = ref([])

// Действие над строкой: какая заявка сейчас отправляется и какие отказы показать у строк.
const busyId = ref(null)
const rowErrors = ref({})
const notice = ref('')

const route = useRoute()
const router = useRouter()
const isFitter = computed(() => currentUser.value?.role === 'Fitter')
const filters = computed(() => {
  const { status, equipmentId, mine } = route.query
  return {
    ...(status && { status }),
    ...(equipmentId && { equipmentId }),
    ...(mine === 'true' && { mine }),
  }
})

function setFilter(key, value) {
  router.push({ query: { ...route.query, [key]: value || undefined } })
}

async function loadReferences() {
  if (currentUser.value?.role === 'Mechanic') {
    try {
      fitters.value = await getFitters()
    } catch {
      fitters.value = []
    }
  }
}

let pending
onUnmounted(() => pending?.abort())

async function load() {
  pending?.abort()
  const controller = new AbortController()
  pending = controller
  screen.value = 'loading'
  errorText.value = ''
  try {
    const rows = await getWorkOrders(filters.value, controller.signal)
    if (controller.signal.aborted) return
    workOrders.value = rows
    screen.value = workOrders.value.length === 0 ? 'empty' : 'data'
  } catch (error) {
    if (controller.signal.aborted) return
    errorText.value = errorMessage(error)
    screen.value = 'error'
  }
}

// Общий путь для «Назначить», «В ремонт», «Выполнена», «Отменить»:
// запрос → обновить список с текущими фильтрами или показать отказ у строки.
async function act(id, request, doneText) {
  if (busyId.value !== null) return
  busyId.value = id
  notice.value = ''
  rowErrors.value = { ...rowErrors.value, [id]: '' }
  try {
    const updated = await request()
    await load()
    notice.value = `${updated.number}: ${doneText}`
  } catch (error) {
    // 403 — «Нет прав на изменение этой заявки…» (ФТ-8), 409 — недопустимый переход: текст сервера.
    rowErrors.value = { ...rowErrors.value, [id]: errorMessage(error) }
  } finally {
    busyId.value = null
  }
}

const statusDone = {
  InProgress: 'переведена в ремонт',
  Closed: 'выполнена',
  Cancelled: 'отменена',
}

function onAssign(id, fitterId) {
  const name = fitters.value.find((f) => f.id === fitterId)?.fullName ?? `id ${fitterId}`
  act(id, () => assignWorkOrder(id, fitterId), `назначен исполнитель ${name}`)
}

function onStatus(id, status) {
  act(id, () => changeWorkOrderStatus(id, status), statusDone[status])
}

onMounted(loadReferences)
watch(filters, load, { immediate: true })
</script>

<template>
  <main>
    <h1>Заявки на ремонт</h1>

    <div class="filters">
      <label>
        Статус
        <select :value="filters.status || ''" @change="setFilter('status', $event.target.value)">
          <option value="">все</option>
          <option value="New">Новая</option>
          <option value="InProgress">В ремонте</option>
          <option value="Closed">Выполнена</option>
          <option value="Cancelled">Отменена</option>
        </select>
      </label>
      <label>
        ID оборудования
        <input type="number" min="1" :value="filters.equipmentId || ''"
          @change="setFilter('equipmentId', $event.target.value)" />
      </label>
      <label v-if="isFitter" class="mine">
        <input :checked="!!filters.mine" @change="setFilter('mine', $event.target.checked && 'true')" type="checkbox" />
        Мои заявки
      </label>
      <button type="button" @click="load">Обновить</button>
    </div>

    <p v-if="notice" class="notice" role="status">{{ notice }}</p>

    <p v-if="screen === 'loading'" class="state" role="status" aria-live="polite">Загрузка…</p>

    <div v-else-if="screen === 'empty'" class="state">
      <p v-if="Object.keys(filters).length">По выбранным фильтрам заявок нет.</p>
      <p v-else>Заявок пока нет.</p>
      <router-link v-if="['Foreman', 'Mechanic'].includes(currentUser?.role)" to="/new">
        Создать заявку
      </router-link>
    </div>

    <template v-else-if="screen === 'data'">
      <WorkOrderTable
        :items="workOrders"
        :user="currentUser"
        :fitters="fitters"
        :busy-id="busyId"
        :row-errors="rowErrors"
        @assign="onAssign"
        @status="onStatus"
      />
    </template>

    <div v-else class="state state-error" role="alert">
      <p>{{ errorText }}</p>
      <button type="button" @click="load">Повторить</button>
    </div>
  </main>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
}

.filters label {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filters input[type="number"] {
  width: 7em;
}

.mine input {
  width: auto;
}

.state {
  padding: 20px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.state p {
  margin: 0 0 8px;
}

.state p:last-child {
  margin-bottom: 0;
}

.state-error {
  border-left: 4px solid var(--danger);
}
</style>
