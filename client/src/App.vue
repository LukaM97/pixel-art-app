<template>
  <div class="min-h-screen flex flex-col">
    <div class="flex-1">
      <nav class="sticky top-0 z-50 bg-[brown] shadow-xl/90">
        <div class="flex gap-4 items-center">
          <div>
            <router-link :to="{ name: 'Home' }"><img class="w-[50px] h-[50px] m-2" src="@/assets/images/logo.png"></router-link>
          </div>
          <div class="flex gap-2">
            <div>
              <router-link :to="{ name: 'Home' }">Home</router-link>
            </div>
            <div>
              <router-link :to="{ name: 'Gallery' }">Gallery</router-link>
            </div>
            <div>
              <router-link :to="{ name: 'New' }">New</router-link>
            </div>
            <div v-if="!authStore.isAuthenticated">
               <router-link :to="{ name: 'Login' }">Login</router-link>
            </div>
            <div v-if="!authStore.isAuthenticated">
              <router-link :to="{ name: 'Register' }">Register</router-link>
            </div>
            <div v-if="authStore.isAuthenticated">
              <a @click="onLogout">Logout</a>
            </div>
          </div>
        </div>
      </nav>
      <router-view />
    </div>
    <footer class="mt-auto bg-black text-center">
      <p class="text-white">By Luka Mlinko RN89/25</p>
    </footer>
  </div>
</template>
<style scoped></style>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();
const router = useRouter();

function onLogout() {
  authStore.logout();
  router.push({ name: 'Login' });
}
</script>