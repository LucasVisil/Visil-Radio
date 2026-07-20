<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../lib/api'

// Número que recebe as sugestões via WhatsApp (formato internacional, sem símbolos).
const WHATSAPP_NUMBER = '5511987028524'

interface Playlist {
  id: number
  name: string
}

const isOpen = ref(false)
const playlists = ref<Playlist[]>([])
const selectedPlaylistId = ref('')
const songTitle = ref('')
const artistName = ref('')

async function loadPlaylists() {
  playlists.value = await api.get<Playlist[]>('/radio/playlists')
}

function openForm() {
  isOpen.value = true
  if (playlists.value.length === 0) loadPlaylists()
}

function closeForm() {
  isOpen.value = false
}

function handleSubmit() {
  const playlistName = playlists.value.find((p) => p.id === Number(selectedPlaylistId.value))?.name ?? ''

  const message = [
    'Sugestão de música para a Rádio Visil Lab:',
    `Playlist: ${playlistName}`,
    `Música: ${songTitle.value.trim()}`,
    `Artista/Banda: ${artistName.value.trim()}`,
  ].join('\n')

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
  window.open(url, '_blank')

  selectedPlaylistId.value = ''
  songTitle.value = ''
  artistName.value = ''
  isOpen.value = false
}

onMounted(loadPlaylists)
</script>

<template>
  <button
    class="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] shadow-lg transition hover:brightness-110"
    aria-label="Sugerir música pelo WhatsApp"
    @click="openForm"
  >
    <svg viewBox="0 0 32 32" class="h-7 w-7 fill-white">
      <path
        d="M16.004 2.667c-7.363 0-13.333 5.97-13.333 13.333 0 2.351.615 4.646 1.783 6.666l-1.891 6.907 7.073-1.856a13.27 13.27 0 0 0 6.368 1.616h.006c7.362 0 13.332-5.97 13.332-13.333 0-3.56-1.386-6.906-3.903-9.423a13.24 13.24 0 0 0-9.435-3.91zm0 24.4h-.005a11.08 11.08 0 0 1-5.646-1.546l-.405-.24-4.198 1.101 1.12-4.09-.264-.42a11.06 11.06 0 0 1-1.7-5.872c0-6.122 4.981-11.1 11.103-11.1a11.03 11.03 0 0 1 7.853 3.256 11.03 11.03 0 0 1 3.248 7.85c0 6.122-4.98 11.1-11.106 11.1zm6.09-8.312c-.334-.167-1.973-.973-2.279-1.084-.306-.111-.528-.167-.75.167-.222.334-.86 1.084-1.055 1.306-.194.223-.389.25-.723.084-.334-.167-1.409-.519-2.684-1.654-.992-.885-1.663-1.978-1.858-2.312-.194-.334-.02-.514.146-.68.15-.15.334-.39.5-.585.167-.195.223-.334.334-.556.111-.223.056-.417-.028-.584-.084-.167-.75-1.807-1.028-2.474-.271-.65-.546-.562-.75-.573l-.639-.011c-.222 0-.583.083-.889.417-.306.334-1.167 1.14-1.167 2.78 0 1.64 1.195 3.225 1.361 3.447.167.223 2.352 3.592 5.699 5.037.796.344 1.417.55 1.901.703.799.254 1.526.218 2.1.132.641-.096 1.973-.807 2.251-1.586.278-.78.278-1.448.195-1.587-.084-.14-.306-.223-.64-.39z"
      />
    </svg>
  </button>

  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
    <form
      class="w-full max-w-sm rounded-xl border border-neutral-800 bg-neutral-900 p-6 text-white shadow-lg"
      @submit.prevent="handleSubmit"
    >
      <h2 class="mb-4 text-lg font-semibold">Sugerir música</h2>

      <label class="mb-1 block text-sm text-neutral-300" for="suggest-playlist">Playlist</label>
      <select
        id="suggest-playlist"
        v-model="selectedPlaylistId"
        required
        class="mb-4 w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-brand"
      >
        <option value="" disabled>Selecione uma playlist</option>
        <option v-for="playlist in playlists" :key="playlist.id" :value="playlist.id">
          {{ playlist.name }}
        </option>
      </select>

      <label class="mb-1 block text-sm text-neutral-300" for="suggest-song">Nome da música</label>
      <input
        id="suggest-song"
        v-model="songTitle"
        type="text"
        required
        class="mb-4 w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-brand"
      />

      <label class="mb-1 block text-sm text-neutral-300" for="suggest-artist">Cantor ou banda</label>
      <input
        id="suggest-artist"
        v-model="artistName"
        type="text"
        required
        class="mb-5 w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-brand"
      />

      <div class="flex gap-2">
        <button
          type="button"
          class="flex-1 rounded-md border border-neutral-700 py-2 text-sm font-semibold hover:bg-neutral-800"
          @click="closeForm"
        >
          Cancelar
        </button>
        <button
          type="submit"
          class="flex-1 rounded-md bg-brand py-2 text-sm font-semibold hover:bg-brand-dark"
        >
          Sugerir música
        </button>
      </div>
    </form>
  </div>
</template>
