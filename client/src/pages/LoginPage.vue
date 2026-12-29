<template>
    <div class="login-container">
        <h1 class="login-title">Login</h1>
        <form class="login-form" @submit.prevent="onSubmit">
            <div class="form-group">
                <div>
                    <label>Username:</label>
                    <input v-model="form.username" type="username" @blur="validateUsername" />
                </div>
                <span v-if="errors.username" style="color: red">{{ errors.username }}</span>
            </div>

            <div class="form-group">
                <div>
                    <label>Password:</label>
                    <input v-model="form.password" type="password" @blur="validatePassword" />
                </div>
                <span v-if="errors.password" style="color: red">{{ errors.password }}</span>
            </div>

            <button type="submit">Pošalji</button>
        </form>
    </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { getErrorMessage } from '@/types/api';

const router = useRouter();
const authStore = useAuthStore();

const form = reactive({
  username: '',
  password: ''
})

const errors = reactive({
  username: '',
  password: ''
})

const submitting = ref(false);
const statusMessage = ref('');
const isError = ref(false);

function validateUsername() {
  if (!form.username) {
    errors.username = 'You must enter a username'
  } else if (form.username.length < 2 || form.username.length > 32) {
    errors.username = 'Enter the correct username'
  } else {
    errors.username = ''
  }
}

function validatePassword() {
  errors.password = form.password.length < 8 || form.password.length > 128 
    ? 'Password needs to have more than 8 and less than 128 characters' 
    : ''
}

async function onSubmit() {
  validateUsername()
  validatePassword()

  if (errors.username || errors.password) return;

  submitting.value = true;
  statusMessage.value = '';
  isError.value = false;

  try {
    await authStore.login(form.username.trim(), form.password);
    statusMessage.value = 'Uspešna prijava!';
    await router.push({ name: 'Gallery' });
  } catch (err) {
    isError.value = true;
    statusMessage.value = getErrorMessage(err, 'Neuspešna prijava.');
  } finally {
    submitting.value = false;
  }
}
</script>