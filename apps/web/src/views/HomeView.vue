<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { api } from '../lib/api'
import SuggestSongButton from '../components/SuggestSongButton.vue'

interface Station {
  id: number
  name: string
}

interface QueueItem {
  type: 'track' | 'announcement'
  id: number
  title: string
  url: string
  durationMs: number
}

interface QueueResponse {
  playlistName: string | null
  items: QueueItem[]
  startIndex: number
  startOffsetMs: number
}

const stations = ref<Station[]>([])
const currentStationId = ref<number | null>(null)
const currentStationName = ref<string | null>(null)
const queue = ref<QueueItem[]>([])
const currentIndex = ref(0)
const isPlaying = ref(false)
const isLoading = ref(false)
const audioRef = ref<HTMLAudioElement | null>(null)

// Offset (em segundos) pra aplicar assim que os metadados do próximo áudio carregarem.
// Só é usado ao entrar/ressincronizar — faixas seguintes tocadas via "ended" começam do zero.
let pendingOffsetSeconds = 0

async function loadStations() {
  stations.value = await api.get<Station[]>('/radio/stations')
}

function handleLoadedMetadata() {
  const audio = audioRef.value
  if (!audio) return
  if (pendingOffsetSeconds > 0 && pendingOffsetSeconds < audio.duration) {
    audio.currentTime = pendingOffsetSeconds
  }
  pendingOffsetSeconds = 0
}

function playCurrent() {
  const current = queue.value[currentIndex.value]
  const audio = audioRef.value
  if (!current || !audio) return
  audio.src = api.fileUrl(current.url)
  audio.play()
  isPlaying.value = true
}

async function tuneIn(stationId: number) {
  isLoading.value = true
  try {
    const data = await api.get<QueueResponse>(`/radio/queue/${stationId}`)
    currentStationId.value = stationId
    currentStationName.value = data.playlistName
    queue.value = data.items
    currentIndex.value = data.startIndex
    pendingOffsetSeconds = data.startOffsetMs / 1000

    if (queue.value.length > 0) {
      playCurrent()
    }
  } finally {
    isLoading.value = false
  }
}

function handleStop() {
  audioRef.value?.pause()
  isPlaying.value = false
  currentStationId.value = null
}

async function handleEnded() {
  currentIndex.value += 1

  if (currentIndex.value >= queue.value.length && currentStationId.value) {
    // Deu a volta na fila: ressincroniza com o servidor (corrige deriva e pega mudanças
    // que o admin tenha feito na playlist nesse meio tempo).
    const data = await api.get<QueueResponse>(`/radio/queue/${currentStationId.value}`)
    queue.value = data.items
    currentIndex.value = data.startIndex
    pendingOffsetSeconds = data.startOffsetMs / 1000
  }

  if (queue.value.length > 0) {
    playCurrent()
  } else {
    isPlaying.value = false
  }
}

let pollInterval: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  loadStations()
  pollInterval = setInterval(loadStations, 20000)
})

onUnmounted(() => {
  if (pollInterval) clearInterval(pollInterval)
})
</script>

<template>
  <main class="flex min-h-screen flex-col items-center gap-6 bg-neutral-950 px-4 py-12 text-center text-white">
    <img src="/logo.png" alt="Rádio Visil Lab" class="h-36 w-36 mix-blend-screen sm:h-44 sm:w-44" />

    <h1 class="text-4xl font-bold">Rádio Visil Lab</h1>

    <div v-if="isPlaying" class="flex flex-col items-center gap-3">
      <p class="text-neutral-400">
        No ar: <span class="text-white">{{ currentStationName }}</span>
      </p>
      <p v-if="queue[currentIndex]" class="text-sm text-neutral-400">
        Tocando agora:
        <span class="text-white">{{ queue[currentIndex].title }}</span>
        <span v-if="queue[currentIndex].type === 'announcement'" class="ml-1 text-brand">(chamada)</span>
      </p>
      <button
        class="rounded-full border border-neutral-700 px-10 py-4 text-lg font-semibold hover:bg-neutral-900"
        @click="handleStop"
      >
        Parar
      </button>
    </div>

    <div v-else class="flex w-full max-w-md flex-col gap-3">
      <p v-if="stations.length === 0" class="text-neutral-400">Nenhuma estação no ar agora.</p>

      <div
        v-for="station in stations"
        :key="station.id"
        class="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900 px-5 py-4"
      >
        <p class="text-left font-semibold">{{ station.name }}</p>
        <button
          :disabled="isLoading"
          class="rounded-full bg-brand px-6 py-2 text-sm font-semibold transition hover:bg-brand-dark disabled:opacity-50"
          @click="tuneIn(station.id)"
        >
          Ouvir agora
        </button>
      </div>
    </div>

    <audio ref="audioRef" class="hidden" @ended="handleEnded" @loadedmetadata="handleLoadedMetadata" />

    <SuggestSongButton />
  </main>
</template>
