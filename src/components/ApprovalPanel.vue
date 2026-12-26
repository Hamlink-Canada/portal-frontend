<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

const props = defineProps({ apiFetch: { type: Function, required: true }, isAdmin: Boolean })
const { t } = useI18n()
const router = useRouter()
const personal = ref(null)
const queue = ref(null)
const personalError = ref('')
const personalLoading = ref(false)
const queueError = ref('')
const queueLoading = ref(false)
const actionError = ref('')
const reasons = reactive(Object.create(null))
const saving = ref(false)
const userId = ref('')
let personalGeneration = 0
let queueGeneration = 0

async function loadPersonal() {
  const generation = ++personalGeneration
  personalLoading.value = true
  try {
    const result = await props.apiFetch('v1/personal-site-request')
    if (generation === personalGeneration) { personal.value = result; personalError.value = '' }
  } catch (e) {
    if (generation === personalGeneration) { personal.value = null; personalError.value = e.message }
  } finally { if (generation === personalGeneration) personalLoading.value = false }
}
async function loadQueue() {
  if (!props.isAdmin) return
  const generation = ++queueGeneration
  queue.value = null
  queueError.value = ''
  queueLoading.value = true
  try {
    const result = await props.apiFetch('v1/approvals')
    if (generation === queueGeneration) { queue.value = result; queueError.value = '' }
  } catch (e) {
    if (generation === queueGeneration) { queue.value = null; queueError.value = e.message }
  } finally { if (generation === queueGeneration) queueLoading.value = false }
}
function refresh() {
  void loadPersonal()
  return loadQueue()
}
async function submit() {
  if (saving.value) return
  saving.value = true
  try { await props.apiFetch('v1/personal-site-request', { method: 'POST' }); actionError.value = ''; await refresh() }
  catch (e) { actionError.value = e.message }
  finally { saving.value = false }
}
async function decide(user, action, submissionId) {
  if (saving.value) return
  const reason = action === 'reject' ? (reasons[submissionId] || '').trim() : undefined
  if (action === 'reject' && !reason) { actionError.value = t('approvals.reasonRequired'); return }
  saving.value = true
  try {
    await props.apiFetch(`v1/approvals/personal-site/${encodeURIComponent(user)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, reason, submission_id: submissionId }) })
    if (submissionId != null) delete reasons[submissionId]
    actionError.value = ''
    await refresh()
  } catch (e) { actionError.value = e.message; await refresh() }
  finally { saving.value = false }
}
onMounted(refresh)
</script>

<template>
  <v-card class="pa-4 mt-5" max-width="720" variant="outlined">
    <div class="text-h6">{{ t('approvals.personalTitle') }}</div>
    <v-alert v-if="personalError" type="error" class="my-3">{{ personalError }}</v-alert>
    <v-alert v-if="actionError" type="error" class="my-3">{{ actionError }}</v-alert>
    <template v-if="personal">
      <p>{{ t('approvals.allowance', { count: personal.max_sites }) }}</p>
      <p v-if="personal.status">{{ t('approvals.status') }}: {{ t(`approvals.states.${personal.status}`) }}</p>
      <p v-if="personal.reason">{{ t('approvals.reason') }}: {{ personal.reason }}</p>
      <v-btn v-if="personal.max_sites === 0 && personal.status !== 'pending'" :disabled="saving || personalLoading" class="mt-3" color="primary" @click="submit">{{ t('approvals.request') }}</v-btn>
    </template>
  </v-card>
  <v-card v-if="isAdmin" class="pa-4 mt-5" max-width="720" variant="outlined">
    <div class="text-h6">{{ t('approvals.queue') }}</div>
    <v-alert v-if="queueError" type="error" class="my-3">{{ queueError }}</v-alert>
    <p v-if="queueLoading">{{ t('approvals.loadingQueue') }}</p>
    <p v-if="queue && !queue.requests.length && !queue.entities.length">{{ t('approvals.empty') }}</p>
    <div v-for="item in queue?.requests || []" :key="item.user_id" class="mb-4">
      <div>{{ t('approvals.personalRequest') }}: {{ item.user_id }}</div>
      <v-text-field v-model="reasons[item.submission_id]" :label="t('approvals.reasonForRejection')" maxlength="2000" />
      <v-btn size="small" :disabled="saving" @click="decide(item.user_id, 'approve', item.submission_id)">{{ t('approvals.approve') }}</v-btn>
      <v-btn size="small" :disabled="saving" @click="decide(item.user_id, 'reject', item.submission_id)">{{ t('approvals.reject') }}</v-btn>
    </div>
    <div v-for="entity in queue?.entities || []" :key="entity.id" class="mb-3">
      <v-btn variant="text" @click="router.push({ name: 'entity-detail', params: { id: entity.id } })">{{ entity.name }} — {{ t('approvals.review') }}</v-btn>
    </div>
    <v-text-field v-model="userId" :label="t('approvals.userId')" />
    <v-btn :disabled="saving || !userId.trim()" @click="decide(userId.trim(), 'remove')">{{ t('approvals.remove') }}</v-btn>
  </v-card>
</template>
