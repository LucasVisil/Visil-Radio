import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../lib/api'

export const useAuthStore = defineStore('auth', () => {
  const username = ref<string | null>(null)
  const isChecking = ref(true)

  async function fetchMe() {
    try {
      const data = await api.get<{ username: string }>('/auth/me')
      username.value = data.username
    } catch {
      username.value = null
    } finally {
      isChecking.value = false
    }
  }

  async function login(usernameInput: string, password: string) {
    const data = await api.post<{ username: string }>('/auth/login', {
      username: usernameInput,
      password,
    })
    username.value = data.username
  }

  async function logout() {
    await api.post('/auth/logout')
    username.value = null
  }

  return { username, isChecking, fetchMe, login, logout }
})
