<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import PlaylistManager from '../components/admin/PlaylistManager.vue'
import AnnouncementManager from '../components/admin/AnnouncementManager.vue'

const router = useRouter()
const authStore = useAuthStore()

const activeTab = ref<'playlists' | 'announcements'>('playlists')

async function handleLogout() {
  await authStore.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <main class="min-h-screen bg-neutral-950 p-8 text-white">
    <header class="mb-8 flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold">Painel do Admin</h1>
        <p class="text-sm text-neutral-400">Logado como {{ authStore.username }}</p>
      </div>
      <button
        class="rounded-md border border-neutral-700 px-4 py-2 text-sm hover:bg-neutral-800"
        @click="handleLogout"
      >
        Sair
      </button>
    </header>

    <nav class="mb-6 flex gap-2">
      <button
        class="rounded-md px-4 py-2 text-sm font-medium"
        :class="activeTab === 'playlists' ? 'bg-brand' : 'bg-neutral-900 hover:bg-neutral-800'"
        @click="activeTab = 'playlists'"
      >
        Playlists
      </button>
      <button
        class="rounded-md px-4 py-2 text-sm font-medium"
        :class="activeTab === 'announcements' ? 'bg-brand' : 'bg-neutral-900 hover:bg-neutral-800'"
        @click="activeTab = 'announcements'"
      >
        Chamadas
      </button>
    </nav>

    <PlaylistManager v-if="activeTab === 'playlists'" />
    <AnnouncementManager v-else />
  </main>
</template>
