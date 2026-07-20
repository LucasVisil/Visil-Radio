<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../../lib/api'

interface Playlist {
  id: number
  name: string
  isActive: boolean
  _count?: { tracks: number }
}

interface Track {
  id: number
  title: string
  filename: string
  position: number
}

const playlists = ref<Playlist[]>([])
const selectedPlaylistId = ref<number | null>(null)
const tracks = ref<Track[]>([])
const newPlaylistName = ref('')
const uploadTitle = ref('')
const uploadFile = ref<File | null>(null)
const isUploading = ref(false)
const error = ref('')

async function loadPlaylists() {
  playlists.value = await api.get<Playlist[]>('/playlists')
}

async function loadTracks(id: number) {
  const playlist = await api.get<{ tracks: Track[] }>(`/playlists/${id}`)
  tracks.value = playlist.tracks
}

async function selectPlaylist(id: number) {
  selectedPlaylistId.value = id
  await loadTracks(id)
}

async function createPlaylist() {
  if (!newPlaylistName.value.trim()) return
  await api.post('/playlists', { name: newPlaylistName.value.trim() })
  newPlaylistName.value = ''
  await loadPlaylists()
}

async function toggleActive(playlist: Playlist) {
  await api.patch(`/playlists/${playlist.id}`, { isActive: !playlist.isActive })
  await loadPlaylists()
}

async function deletePlaylist(id: number) {
  if (!confirm('Excluir esta playlist e todas as faixas dela?')) return
  await api.delete(`/playlists/${id}`)
  if (selectedPlaylistId.value === id) {
    selectedPlaylistId.value = null
    tracks.value = []
  }
  await loadPlaylists()
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  uploadFile.value = target.files?.[0] ?? null
}

async function uploadTrack() {
  if (!uploadFile.value || !selectedPlaylistId.value) return
  error.value = ''
  isUploading.value = true
  try {
    const form = new FormData()
    form.append('title', uploadTitle.value || uploadFile.value.name)
    form.append('file', uploadFile.value)
    await api.post(`/playlists/${selectedPlaylistId.value}/tracks`, form)
    uploadTitle.value = ''
    uploadFile.value = null
    await loadTracks(selectedPlaylistId.value)
    await loadPlaylists()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Erro ao enviar arquivo.'
  } finally {
    isUploading.value = false
  }
}

async function deleteTrack(trackId: number) {
  if (!selectedPlaylistId.value) return
  await api.delete(`/tracks/${trackId}`)
  await loadTracks(selectedPlaylistId.value)
  await loadPlaylists()
}

async function moveTrack(index: number, direction: -1 | 1) {
  if (!selectedPlaylistId.value) return
  const targetIndex = index + direction
  if (targetIndex < 0 || targetIndex >= tracks.value.length) return

  const reordered = [...tracks.value]
  const [item] = reordered.splice(index, 1)
  reordered.splice(targetIndex, 0, item)
  tracks.value = reordered

  await api.patch(`/playlists/${selectedPlaylistId.value}/tracks/reorder`, {
    trackIds: reordered.map((track) => track.id),
  })
}

onMounted(loadPlaylists)
</script>

<template>
  <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
    <section class="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
      <h2 class="mb-4 text-lg font-semibold">Playlists</h2>

      <form class="mb-4 flex gap-2" @submit.prevent="createPlaylist">
        <input
          v-model="newPlaylistName"
          type="text"
          placeholder="Nome da nova playlist"
          class="flex-1 rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <button
          type="submit"
          class="rounded-md bg-brand px-4 py-2 text-sm font-semibold hover:bg-brand-dark"
        >
          Criar
        </button>
      </form>

      <ul class="flex flex-col gap-2">
        <li
          v-for="playlist in playlists"
          :key="playlist.id"
          class="flex items-center justify-between rounded-md border px-3 py-2"
          :class="playlist.id === selectedPlaylistId ? 'border-brand' : 'border-neutral-800'"
        >
          <button class="flex-1 text-left" @click="selectPlaylist(playlist.id)">
            <span class="font-medium">{{ playlist.name }}</span>
            <span class="ml-2 text-xs text-neutral-400">({{ playlist._count?.tracks ?? 0 }} faixas)</span>
            <span v-if="playlist.isActive" class="ml-2 rounded bg-green-600/20 px-2 py-0.5 text-xs text-green-400">
              NO AR
            </span>
          </button>
          <div class="flex gap-2">
            <button
              class="rounded-md border border-neutral-700 px-2 py-1 text-xs hover:bg-neutral-800"
              @click="toggleActive(playlist)"
            >
              {{ playlist.isActive ? 'Desativar' : 'Ativar' }}
            </button>
            <button
              class="rounded-md border border-red-900 px-2 py-1 text-xs text-red-400 hover:bg-red-950"
              @click="deletePlaylist(playlist.id)"
            >
              Excluir
            </button>
          </div>
        </li>
      </ul>
    </section>

    <section class="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
      <h2 class="mb-4 text-lg font-semibold">Faixas</h2>

      <p v-if="!selectedPlaylistId" class="text-sm text-neutral-400">
        Selecione uma playlist para gerenciar as faixas.
      </p>

      <template v-else>
        <form class="mb-4 flex flex-col gap-2" @submit.prevent="uploadTrack">
          <input
            v-model="uploadTitle"
            type="text"
            placeholder="Título da faixa (opcional)"
            class="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <input
            type="file"
            accept="audio/*"
            class="text-sm"
            @change="handleFileChange"
          />
          <button
            type="submit"
            :disabled="isUploading || !uploadFile"
            class="rounded-md bg-brand px-4 py-2 text-sm font-semibold hover:bg-brand-dark disabled:opacity-50"
          >
            {{ isUploading ? 'Enviando...' : 'Enviar faixa' }}
          </button>
          <p v-if="error" class="text-sm text-red-400">{{ error }}</p>
        </form>

        <ul class="flex flex-col gap-2">
          <li
            v-for="(track, index) in tracks"
            :key="track.id"
            class="flex items-center justify-between rounded-md border border-neutral-800 px-3 py-2"
          >
            <span>{{ index + 1 }}. {{ track.title }}</span>
            <div class="flex gap-1">
              <button
                class="rounded-md border border-neutral-700 px-2 py-1 text-xs hover:bg-neutral-800 disabled:opacity-30"
                :disabled="index === 0"
                @click="moveTrack(index, -1)"
              >
                ↑
              </button>
              <button
                class="rounded-md border border-neutral-700 px-2 py-1 text-xs hover:bg-neutral-800 disabled:opacity-30"
                :disabled="index === tracks.length - 1"
                @click="moveTrack(index, 1)"
              >
                ↓
              </button>
              <button
                class="rounded-md border border-red-900 px-2 py-1 text-xs text-red-400 hover:bg-red-950"
                @click="deleteTrack(track.id)"
              >
                Excluir
              </button>
            </div>
          </li>
        </ul>
      </template>
    </section>
  </div>
</template>
