<template>
  <div class="p-6 max-w-6xl mx-auto">
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <h1 class="text-2xl font-bold">Galerija</h1>
        <p v-if="authorFilter" class="text-sm text-gray-600 mt-1">
          Filtrirano po autoru ID: <span class="font-mono">{{ authorFilter }}</span>
          <button type="button" @click="clearAuthorFilter" class="ml-2 text-blue-600 underline">
            Prikaži sve
          </button>
        </p>
      </div>

      <div class="flex items-center gap-2">
        <label class="text-sm">Po stranici:</label>
        <select v-model.number="limit" @change="goToPage(1)" class="border rounded px-2 py-1">
          <option :value="6">6</option>
          <option :value="12">12</option>
          <option :value="24">24</option>
        </select>
      </div>
    </div>

    <p
      v-if="statusMsg"
      :class="statusError ? 'text-red-600 mb-4 font-medium' : 'text-green-700 mb-4 font-medium'"
    >
      {{ statusMsg }}
    </p>

    <div v-if="loading" class="py-12 text-center text-gray-600">
      Učitavanje crteža...
    </div>

    <div v-else-if="pictures.length === 0" class="py-12 text-center text-gray-500 border rounded-lg">
      Trenutno nema sačuvanih crteža za prikaz.
    </div>

    <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
      <div
        v-for="pic in pictures"
        :key="pic.picture_id"
        class="border rounded-lg p-4 shadow-sm flex flex-col justify-between bg-white"
      >
        <div>
          <div
            @click="openInDraw(pic.picture_id)"
            class="cursor-pointer mb-3 flex justify-center bg-gray-100 p-3 rounded"
          >
            <div
              class="grid border border-gray-300"
              :style="{
                gridTemplateColumns: `repeat(${pic.picture_data.length}, 8px)`,
                width: `${pic.picture_data.length * 8}px`,
                height: `${pic.picture_data.length * 8}px`
              }"
            >
              <template v-for="(_, y) in pic.picture_data[0]?.length ?? 0" :key="`py-${y}`">
                <div
                  v-for="(__, x) in pic.picture_data.length"
                  :key="`px-${x}-${y}`"
                  class="w-[8px] h-[8px]"
                  :style="{ backgroundColor: pic.picture_data[x][y] }"
                />
              </template>
            </div>
          </div>

          <h2
            @click="openInDraw(pic.picture_id)"
            class="text-lg font-semibold cursor-pointer hover:text-blue-600"
          >
            {{ pic.name }}
          </h2>

          <p class="text-sm text-gray-700 mt-1">
            Autor:
            <button
              type="button"
              @click="filterByAuthor(pic.author.user_id)"
              class="text-blue-600 hover:underline font-medium"
            >
              {{ pic.author.username }}
            </button>
          </p>

          <p class="text-xs text-gray-500 mt-1">
            Kreirano: {{ formatDate(pic.created_at) }}
          </p>
        </div>

        <div v-if="isOwnPicture(pic.author.user_id)" class="mt-4 pt-3 border-t flex flex-col gap-2">
          <div v-if="renamingId === pic.picture_id" class="flex gap-2">
            <input
              v-model="renameValue"
              type="text"
              maxlength="40"
              class="border rounded px-2 py-1 text-sm flex-1"
            />
            <button
              type="button"
              @click="confirmRename(pic.picture_id)"
              class="bg-green-600 text-white px-2 py-1 rounded text-sm"
            >
              Sačuvaj
            </button>
            <button
              type="button"
              @click="renamingId = null"
              class="bg-gray-300 px-2 py-1 rounded text-sm"
            >
              Otkaži
            </button>
          </div>

          <div v-else class="flex items-center justify-between gap-2">
            <button
              type="button"
              @click="startRename(pic.picture_id, pic.name)"
              class="text-sm bg-amber-100 hover:bg-amber-200 text-amber-900 px-3 py-1 rounded"
            >
              Promeni ime
            </button>

            <button
              v-if="confirmDeleteId !== pic.picture_id"
              type="button"
              @click="confirmDeleteId = pic.picture_id"
              class="text-sm bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded"
            >
              Obriši
            </button>

            <div v-else class="flex items-center gap-1">
              <button
                type="button"
                @click="confirmDelete(pic.picture_id)"
                class="text-xs bg-red-600 text-white px-2 py-1 rounded"
              >
                Potvrdi brisanje
              </button>
              <button
                type="button"
                @click="confirmDeleteId = null"
                class="text-xs bg-gray-200 px-2 py-1 rounded"
              >
                Ne
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="totalPages > 1" class="mt-8 flex items-center justify-center gap-4">
      <button
        type="button"
        :disabled="page <= 1"
        @click="goToPage(page - 1)"
        class="px-4 py-2 border rounded disabled:opacity-40"
      >
        Prethodna
      </button>
      <span class="text-sm">Strana {{ page }} od {{ totalPages }} (ukupno: {{ total }})</span>
      <button
        type="button"
        :disabled="page >= totalPages"
        @click="goToPage(page + 1)"
        class="px-4 py-2 border rounded disabled:opacity-40"
      >
        Sledeća
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { picturesApi, getErrorMessage, type PictureDto } from '@/types/api';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const pictures = ref<PictureDto[]>([]);
const total = ref<number>(0);
const page = ref<number>(1);
const limit = ref<number>(12);
const loading = ref<boolean>(false);

const statusMsg = ref('');
const statusError = ref(false);

const renamingId = ref<string | null>(null);
const renameValue = ref('');
const confirmDeleteId = ref<string | null>(null);

const authorFilter = computed(() => {
  const q = route.query.author;
  return typeof q === 'string' && q.trim() ? q.trim() : undefined;
});

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / limit.value)));

function setStatus(msg: string, isErr = false) {
  statusMsg.value = msg;
  statusError.value = isErr;
}

function isOwnPicture(picAuthorId: string): boolean {
  return Boolean(authStore.isAuthenticated && authStore.userId && authStore.userId === picAuthorId);
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('sr-RS');
}

function openInDraw(pictureId: string) {
  router.push({ name: 'Draw', params: { pictureId } });
}

function filterByAuthor(userId: string) {
  router.push({ name: 'Gallery', query: { author: userId } });
}

function clearAuthorFilter() {
  router.push({ name: 'Gallery' });
}

function goToPage(nextPage: number) {
  page.value = nextPage;
  fetchPictures();
}

function startRename(pictureId: string, currentName: string) {
  renamingId.value = pictureId;
  renameValue.value = currentName;
  confirmDeleteId.value = null;
}

async function confirmRename(pictureId: string) {
  if (!authStore.token) return;
  const trimmed = renameValue.value.trim();
  if (!trimmed || trimmed.length > 40) {
    setStatus('Naziv mora imati između 1 i 40 karaktera.', true);
    return;
  }

  try {
    await picturesApi.update(pictureId, { name: trimmed }, authStore.token);
    renamingId.value = null;
    setStatus('Naziv crteža je uspešno promenjen.');
    await fetchPictures();
  } catch (err) {
    setStatus(getErrorMessage(err, 'Greška pri promeni naziva.'), true);
  }
}

async function confirmDelete(pictureId: string) {
  if (!authStore.token) return;

  try {
    await picturesApi.remove(pictureId, authStore.token);
    confirmDeleteId.value = null;
    setStatus('Crtež je uspešno obrisan.');
    await fetchPictures();
  } catch (err) {
    setStatus(getErrorMessage(err, 'Greška pri brisanju crteža.'), true);
  }
}

async function fetchPictures() {
  loading.value = true;
  try {
    const res = await picturesApi.list({
      page: page.value,
      limit: limit.value,
      author: authorFilter.value
    });
    pictures.value = res.pictures;
    total.value = res.total;
  } catch (err) {
    setStatus(getErrorMessage(err, 'Greška pri učitavanju galerije.'), true);
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.query.author,
  () => {
    page.value = 1;
    fetchPictures();
  }
);

onMounted(() => {
  fetchPictures();
});
</script>