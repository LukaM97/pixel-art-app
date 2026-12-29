<template>
    <div class="login-container">
        <h1 class="login-title">Register</h1>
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

            <div class="form-group">
                <div>
                    <label>Confirm Password:</label>
                    <input v-model="form.confirmPassword" type="password" @blur="validateConfirmPassword" />
                </div>
                <span v-if="errors.confirmPassword" style="color: red">{{ errors.confirmPassword }}</span>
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
  password: '',
  confirmPassword: ''
})

const errors = reactive({
  username: '',
  password: '',
  confirmPassword: ''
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

function validateConfirmPassword() {
  errors.confirmPassword = form.confirmPassword != form.password 
    ? 'Password does not match' 
    : ''
}

async function onSubmit() {
  validateUsername()
  validatePassword()
  validateConfirmPassword()

  if (errors.username || errors.password || errors.confirmPassword) return;

  submitting.value = true;
  statusMessage.value = '';
  isError.value = false;

  try {
    await authStore.register(form.username.trim(), form.password);
    await router.push({ name: 'Login' });
  } catch (err) {
    isError.value = true;
    statusMessage.value = getErrorMessage(err, 'Registracija nije uspela.');
  } finally {
    submitting.value = false;
  }
}
</script>