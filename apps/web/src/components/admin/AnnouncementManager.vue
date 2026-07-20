<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../../lib/api'

interface Announcement {
  id: number
  title: string
  filename: string
}

const announcements = ref<Announcement[]>([])
const uploadTitle = ref('')
const uploadFile = ref<File | null>(null)
const isUploading = ref(false)
const error = ref('')

async function loadAnnouncements() {
  announcements.value = await api.get<Announcement[]>('/announcements')
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  uploadFile.value = target.files?.[0] ?? null
}

async function uploadAnnouncement() {
  if (!uploadFile.value) return
  error.value = ''
  isUploading.value = true
  try {
    const form = new FormData()
    form.append('title', uploadTitle.value || uploadFile.value.name)
    form.append('file', uploadFile.value)
    await api.post('/announcements', form)
    uploadTitle.value = ''
    uploadFile.value = null
    await loadAnnouncements()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Erro ao enviar arquivo.'
  } finally {
    isUploading.value = false
  }
}

async function deleteAnnouncement(id: number) {
  await api.delete(`/announcements/${id}`)
  await loadAnnouncements()
}

onMounted(loadAnnouncements)
</script>

<template>
  <section class="max-w-lg rounded-lg border border-neutral-800 bg-neutral-900 p-4">
    <h2 class="mb-4 text-lg font-semibold">Chamadas / Vinhetas</h2>
    <p class="mb-4 text-sm text-neutral-400">
      Áudios pré-gravados que a rádio intercala automaticamente entre as músicas.
    </p>

    <form class="mb-4 flex flex-col gap-2" @submit.prevent="uploadAnnouncement">
      <input
        v-model="uploadTitle"
        type="text"
        placeholder="Título da chamada (opcional)"
        class="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-brand"
      />
      <input type="file" accept="audio/*" class="text-sm" @change="handleFileChange" />
      <button
        type="submit"
        :disabled="isUploading || !uploadFile"
        class="rounded-md bg-brand px-4 py-2 text-sm font-semibold hover:bg-brand-dark disabled:opacity-50"
      >
        {{ isUploading ? 'Enviando...' : 'Enviar chamada' }}
      </button>
      <p v-if="error" class="text-sm text-red-400">{{ error }}</p>
    </form>

    <ul class="flex flex-col gap-2">
      <li
        v-for="announcement in announcements"
        :key="announcement.id"
        class="flex items-center justify-between rounded-md border border-neutral-800 px-3 py-2"
      >
        <span>{{ announcement.title }}</span>
        <button
          class="rounded-md border border-red-900 px-2 py-1 text-xs text-red-400 hover:bg-red-950"
          @click="deleteAnnouncement(announcement.id)"
        >
          Excluir
        </button>
      </li>
    </ul>
  </section>
</template>
