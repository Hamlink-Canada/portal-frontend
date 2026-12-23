<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

const props = defineProps({ apiFetch: { type: Function, required: true }, isAdmin: Boolean })
const { t } = useI18n()
const router = useRouter()
const personal = ref(null)
const queue = ref({ entities: [], requests: [] })
const error = ref('')
const reason = ref('')
const userId = ref('')

async function refresh() {
  try {
    personal.value = await props.apiFetch('v1/personal-site-request')
    if (props.isAdmin) queue.value = await props.apiFetch('v1/approvals')
    error.value = ''
  } catch (e) { error.value = e.message }
}
async function submit() {
  try { await props.apiFetch('v1/personal-site-request', { method: 'POST' }); await refresh() }
  catch (e) { error.value = e.message }
}
async function decide(user, action) {
  if (action === 'reject' && !reason.value.trim()) { error.value = t('approvals.reasonRequired'); return }
  try {
    await props.apiFetch(`v1/approvals/personal-site/${encodeURIComponent(user)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, reason: reason.value || undefined }) })
    reason.value = ''
    await refresh()
  } catch (e) { error.value = e.message }
}
onMounted(refresh)
</script>

<template>
  <v-card class="pa-4 mt-5" max-width="720" variant="outlined">
    <div class="text-h6">{{ t('approvals.personalTitle') }}</div>
    <v-alert v-if="error" type="error" class="my-3">{{ error }}</v-alert>
    <template v-if="personal">
      <p>{{ t('approvals.allowance', { count: personal.max_sites }) }}</p>
      <p v-if="personal.status">{{ t('approvals.status') }}: {{ t(`approvals.states.${personal.status}`) }}</p>
      <p v-if="personal.reason">{{ t('approvals.reason') }}: {{ personal.reason }}</p>
      <v-btn v-if="personal.max_sites === 0 && personal.status !== 'pending'" class="mt-3" color="primary" @click="submit">{{ t('approvals.request') }}</v-btn>
    </template>
  </v-card>
  <v-card v-if="isAdmin" class="pa-4 mt-5" max-width="720" variant="outlined">
    <div class="text-h6">{{ t('approvals.queue') }}</div>
    <p v-if="!queue.requests.length && !queue.entities.length">{{ t('approvals.empty') }}</p>
    <v-text-field v-model="reason" :label="t('approvals.reasonForRejection')" maxlength="2000" />
    <div v-for="item in queue.requests" :key="item.user_id" class="mb-4">
      <div>{{ t('approvals.personalRequest') }}: {{ item.user_id }}</div>
      <v-btn size="small" @click="decide(item.user_id, 'approve')">{{ t('approvals.approve') }}</v-btn>
      <v-btn size="small" @click="decide(item.user_id, 'reject')">{{ t('approvals.reject') }}</v-btn>
    </div>
    <div v-for="entity in queue.entities" :key="entity.id" class="mb-3">
      <v-btn variant="text" @click="router.push({ name: 'entity-detail', params: { id: entity.id } })">{{ entity.name }} — {{ t('approvals.review') }}</v-btn>
    </div>
    <v-text-field v-model="userId" :label="t('approvals.userId')" />
    <v-btn :disabled="!userId.trim()" @click="decide(userId.trim(), 'remove')">{{ t('approvals.remove') }}</v-btn>
  </v-card>
</template>
