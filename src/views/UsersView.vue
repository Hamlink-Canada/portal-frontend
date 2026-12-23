<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({ apiFetch: { type: Function, required: true } })
const { t } = useI18n()
const users = ref([])
const query = ref('')
const page = ref(1)
const pages = ref(1)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const editing = ref(null)
const form = ref({ display_name: '', username: '', call_signs: '' })

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await props.apiFetch(`v1/admin/users?q=${encodeURIComponent(query.value || '')}&page=${page.value}`)
    users.value = result.items
    pages.value = result.pagination.pages
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally { loading.value = false }
}
function search() { page.value = 1; load() }
function edit(user) {
  editing.value = user
  form.value = { display_name: user.display_name, username: user.username || '', call_signs: user.call_signs.join(', ') }
}
async function save() {
  saving.value = true
  error.value = ''
  try {
    await props.apiFetch(`v1/admin/users/${encodeURIComponent(editing.value.subject)}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ display_name: form.value.display_name, username: form.value.username || null,
        call_signs: form.value.call_signs.split(',').map((value) => value.trim()).filter(Boolean) }),
    })
    editing.value = null
    await load()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally { saving.value = false }
}
onMounted(load)
</script>

<template>
  <p class="text-body-1 text-medium-emphasis mb-4">{{ t('users.description') }}</p>
  <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
  <v-form class="d-flex ga-2 mb-4" @submit.prevent="search">
    <v-text-field v-model="query" :label="t('common.search')" hide-details clearable />
    <v-btn type="submit" color="primary">{{ t('common.search') }}</v-btn>
  </v-form>
  <v-progress-linear v-if="loading" indeterminate color="primary" />
  <v-card variant="outlined">
    <v-list lines="two">
      <v-list-item v-for="user in users" :key="user.subject" :title="user.display_name" :subtitle="[user.username, user.call_signs.join(', '), user.subject].filter(Boolean).join(' · ')">
        <template #append><v-btn variant="text" @click="edit(user)">{{ t('users.edit') }}</v-btn></template>
      </v-list-item>
      <v-list-item v-if="!loading && !users.length" :title="t('common.noSearchResults')" />
    </v-list>
  </v-card>
  <v-pagination v-if="pages > 1" v-model="page" :length="pages" class="mt-4" @update:model-value="load" />
  <v-dialog :model-value="!!editing" max-width="600" persistent>
    <v-card :title="t('users.editTitle')">
      <v-card-text>
        <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
        <div class="text-body-2 mb-4">{{ editing?.subject }}</div>
        <v-text-field v-model="form.display_name" :label="t('users.displayName')" maxlength="255" />
        <v-text-field v-model="form.username" :label="t('users.username')" maxlength="255" />
        <v-text-field v-model="form.call_signs" :label="t('users.callSigns')" :hint="t('users.callSignsHint')" persistent-hint />
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn :disabled="saving" @click="editing = null">{{ t('users.cancel') }}</v-btn>
        <v-btn color="primary" :loading="saving" :disabled="!form.display_name.trim()" @click="save">{{ t('users.save') }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
