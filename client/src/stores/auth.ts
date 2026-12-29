import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { authApi } from '@/types/api';

const STORAGE_KEY = 'pixeldraw_auth';

interface StoredAuth {
  token: string;
  user_id: string;
  username: string;
}

function loadStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (parsed?.token && parsed?.user_id && parsed?.username) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const initial = loadStoredAuth();

  const token = ref<string | null>(initial?.token ?? null);
  const userId = ref<string | null>(initial?.user_id ?? null);
  const username = ref<string | null>(initial?.username ?? null);

  const isAuthenticated = computed(() => Boolean(token.value));

  function persist() {
    if (token.value && userId.value && username.value) {
      const payload: StoredAuth = {
        token: token.value,
        user_id: userId.value,
        username: username.value
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  async function login(inputUsername: string, password: string) {
    const res = await authApi.login(inputUsername, password);
    token.value = res.token;
    userId.value = res.user_id;
    username.value = res.username;
    persist();
  }

  async function register(inputUsername: string, password: string) {
    await authApi.register(inputUsername, password);
  }

  function logout() {
    token.value = null;
    userId.value = null;
    username.value = null;
    persist();
  }

  return {
    token,
    userId,
    username,
    isAuthenticated,
    login,
    register,
    logout
  };
});