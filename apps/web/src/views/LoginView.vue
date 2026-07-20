<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const error = ref('')
const isSubmitting = ref(false)

async function handleSubmit() {
  error.value = ''
  isSubmitting.value = true
  try {
    await authStore.login(username.value, password.value)
    router.push({ name: 'admin' })
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Erro ao entrar.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-neutral-950 px-4 text-white">
    <form
      class="w-full max-w-sm rounded-xl border border-neutral-800 bg-neutral-900 p-8 shadow-lg"
      @submit.prevent="handleSubmit"
    >
      <h1 class="mb-6 text-2xl font-bold">Rádio Visil Lab</h1>
      <p class="mb-6 text-sm text-neutral-400">Acesso do administrador</p>

      <label class="mb-1 block text-sm text-neutral-300" for="username">Usuário</label>
      <input
        id="username"
        v-model="username"
        type="text"
        autocomplete="username"
        class="mb-4 w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 outline-none focus:border-brand"
        required
      />

      <label class="mb-1 block text-sm text-neutral-300" for="password">Senha</label>
      <input
        id="password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        class="mb-4 w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 outline-none focus:border-brand"
        required
      />

      <p v-if="error" class="mb-4 text-sm text-red-400">{{ error }}</p>

      <button
        type="submit"
        :disabled="isSubmitting"
        class="w-full rounded-md bg-brand py-2 font-semibold transition hover:bg-brand-dark disabled:opacity-50"
      >
        {{ isSubmitting ? 'Entrando...' : 'Entrar' }}
      </button>
    </form>
  </main>
</template>
