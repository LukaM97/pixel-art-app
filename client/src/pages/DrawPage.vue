<template>
  <div class="p-6 max-w-6xl mx-auto">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold">
          {{ loadedPictureId ? `Crtež: ${loadedPictureName}` : 'Novi crtež' }}
        </h1>
        <p v-if="authorName" class="text-sm text-gray-600">Autor: {{ authorName }}</p>
      </div>

      <p
        v-if="feedbackMsg"
        :class="feedbackError ? 'text-red-600 font-medium' : 'text-green-700 font-medium'"
      >
        {{ feedbackMsg }}
      </p>
    </div>

    <div class="mb-6 flex flex-wrap items-end gap-4 p-4 border rounded-lg bg-gray-50">
      <div>
        <label class="block text-sm font-medium mb-1">Veličina platna (6 - 24)</label>
        <div class="flex items-center gap-2">
          <input
            v-model.number="targetSize"
            type="number"
            min="6"
            max="24"
            class="border px-3 py-1.5 rounded w-24 bg-white"
          />
          <button
            type="button"
            @click="applyCanvasSize"
            class="bg-gray-800 text-white px-3 py-1.5 rounded"
          >
            Primeni veličinu
          </button>
        </div>
      </div>

      <div v-if="!loadedPictureId" class="flex-1 min-w-[220px]">
        <label class="block text-sm font-medium mb-1">Naziv crteža (obavezno)</label>
        <input
          v-model="pictureName"
          type="text"
          maxlength="40"
          placeholder="Unesi naziv crteža..."
          class="border px-3 py-1.5 rounded w-full bg-white"
        />
      </div>

      <button
        type="button"
        @click="onSave"
        :disabled="saving || (Boolean(loadedPictureId) && !isOwner)"
        class="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {{ saving ? 'Čuvanje...' : loadedPictureId ? 'Save' : 'Sačuvaj novi crtež' }}
      </button>

      <span v-if="loadedPictureId && !isOwner" class="text-sm text-amber-700">
        Samo autor ovog crteža može da sačuva izmene.
      </span>
    </div>

    <div class="flex items-start justify-between gap-8" :style="cursorStyle">
        <div class="grid grid-cols-[1fr_auto_1fr] items-start gap-8" :style="cursorStyle">
        </div>

        <div
            class="grid border-2 border-black shadow-lg bg-white touch-none"
            :style="{
            gridTemplateColumns: `repeat(${gridSize}, 24px)`,
            width: `${gridSize * 24}px`,
            height: `${gridSize * 24}px`
            }"
        >
            <template v-for="y in gridSize" :key="`row-${y}`">
            <div
                v-for="x in gridSize"
                :key="`cell-${x - 1}-${y - 1}`"
                class="w-[24px] h-[24px] border border-gray-200 select-none"
                :style="{ backgroundColor: grid[x - 1][y - 1] }"
                @pointerdown.prevent="startDraw(x - 1, y - 1)"
                @pointerenter="moveDraw(x - 1, y - 1)"
            </div>
            </template>
        </div>
    
        <div class="flex flex-col gap-4 p-4 border rounded-lg w-44 items-center">
            
            <div class="font-semibold">Alatke</div>
    
            <button
                type="button"
                @click="currentTool = 'cursor'"
                :class="['w-[50px] h-[50px] px-3 py-2 rounded border text-left', currentTool === 'cursor' ? 'bg-sky-100 border-sky-500 font-bold' : '']"
            >
                <img src="@/assets/images/cursor.png" class="pointer-events-none">
            </button>
    
            <button
                type="button"
                @click="currentTool = 'pen'"
                :class="['w-[50px] h-[50px] px-3 py-2 rounded border text-left', currentTool === 'pen' ? 'bg-sky-100 border-sky-500 font-bold' : '']"
            >
                <img src="@/assets/images/pen.png" class="w-[20px] h-[20px] pointer-events-none">
            </button>
    
            <button
                type="button"
                @click="currentTool = 'eraser'"
                :class="['w-[50px] h-[50px] px-3 py-2 rounded border text-left', currentTool === 'eraser' ? 'bg-sky-100 border-sky-500 font-bold' : '']"
            >
                <img src="@/assets/images/eraser.png" class="w-[20px] h-[20px] pointer-events-none">
            </button>
    
            <div class="flex items-center gap-2">
                <label for="colorPicker" class="text-sm font-medium">Boja:</label>
                <input
                    id="colorPicker"
                    type="color"
                    v-model="currentColor"
                    @input="currentTool = 'pen'"
                    class="w-10 h-10 cursor-pointer border-0 bg-transparent"
                />
            </div>
        </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import penIcon from '@/assets/images/pen-icon.png';
import { useAuthStore } from '@/stores/auth';
import { picturesApi, getErrorMessage } from '@/types/api';

const EMPTY_COLOR = '#ffffff';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const gridSize = ref<number>(16);
const targetSize = ref<number>(16);

function createEmptyMatrix(size: number): string[][] {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => EMPTY_COLOR)
  );
}

const grid = ref<string[][]>(createEmptyMatrix(16));

const currentTool = ref<'cursor' | 'pen' | 'eraser'>('pen');
const currentColor = ref<string>('#000000');

const pictureName = ref<string>('');
const loadedPictureId = ref<string | null>(null);
const loadedPictureName = ref<string>('');
const authorId = ref<string | null>(null);
const authorName = ref<string | null>(null);

const saving = ref(false);
const feedbackMsg = ref('');
const feedbackError = ref(false);

const isOwner = computed(() => {
  if (!authStore.isAuthenticated || !authStore.userId || !authorId.value) return false;
  return authStore.userId === authorId.value;
});

const cursorStyle = computed(() => {
  if (currentTool.value === 'pen') {
    return { cursor: `url('${penIcon}') 0 31, crosshair` };
  }
  if (currentTool.value === 'eraser') {
    return { cursor: 'cell' };
  }
  return { cursor: 'default' };
});

function setFeedback(msg: string, isErr = false) {
  feedbackMsg.value = msg;
  feedbackError.value = isErr;
}

function applyCanvasSize() {
  const nextSize = Number(targetSize.value);
  if (!Number.isInteger(nextSize) || nextSize < 6 || nextSize > 24) {
    setFeedback('Veličina platna mora biti ceo broj između 6 i 24.', true);
    return;
  }

  const prevGrid = grid.value;
  const prevSize = gridSize.value;
  const nextGrid = createEmptyMatrix(nextSize);

  const copyLimit = Math.min(prevSize, nextSize);
  for (let x = 0; x < copyLimit; x++) {
    for (let y = 0; y < copyLimit; y++) {
      nextGrid[x][y] = prevGrid[x]?.[y] ?? EMPTY_COLOR;
    }
  }

  grid.value = nextGrid;
  gridSize.value = nextSize;
  targetSize.value = nextSize;
  setFeedback(`Veličina platna postavljena na ${nextSize}x${nextSize}. Crtež je sačuvan.`);
}

async function loadPicture(id: string) {
  setFeedback('Učitavanje crteža...', false);
  try {
    const res = await picturesApi.getById(id);
    const pic = res.picture;
    const size = pic.picture_data.length;

    gridSize.value = size;
    targetSize.value = size;
    grid.value = Array.from({ length: size }, (_, x) =>
      Array.from({ length: size }, (_, y) => pic.picture_data[x]?.[y] ?? EMPTY_COLOR)
    );

    loadedPictureId.value = pic.picture_id;
    loadedPictureName.value = pic.name;
    pictureName.value = pic.name;
    authorId.value = pic.author.user_id;
    authorName.value = pic.author.username;
    setFeedback('');
  } catch (err) {
    setFeedback(getErrorMessage(err, 'Greška pri učitavanju crteža.'), true);
  }
}

function resetForNewPicture() {
  loadedPictureId.value = null;
  loadedPictureName.value = '';
  authorId.value = null;
  authorName.value = null;
  pictureName.value = '';
  gridSize.value = 16;
  targetSize.value = 16;
  grid.value = createEmptyMatrix(16);
  setFeedback('');
}

async function onSave() {
  if (!authStore.isAuthenticated || !authStore.token) {
    setFeedback('Morate biti prijavljeni da biste sačuvali crtež.', true);
    return;
  }

  saving.value = true;
  setFeedback('');

  try {
    if (loadedPictureId.value) {
      await picturesApi.update(
        loadedPictureId.value,
        { picture_data: grid.value },
        authStore.token
      );
      setFeedback('Izmene na crtežu su uspešno sačuvane.');
    } else {
      const trimmedName = pictureName.value.trim();
      if (!trimmedName) {
        setFeedback('Unesite naziv crteža pre čuvanja.', true);
        saving.value = false;
        return;
      }

      const created = await picturesApi.create(
        {
          name: trimmedName,
          picture_data: grid.value
        },
        authStore.token
      );

      loadedPictureId.value = created.picture_id;
      loadedPictureName.value = trimmedName;
      authorId.value = authStore.userId;
      authorName.value = authStore.username;
      setFeedback('Novi crtež je uspešno sačuvan!');
      await router.replace({ name: 'Draw', params: { pictureId: created.picture_id } });
    }
  } catch (err) {
    setFeedback(getErrorMessage(err, 'Greška pri čuvanju crteža.'), true);
  } finally {
    saving.value = false;
  }
}

watch(
  () => route.params.pictureId,
  (newId) => {
    if (typeof newId === 'string' && newId) {
      loadPicture(newId);
    } else {
      resetForNewPicture();
    }
  },
  { immediate: true }
);

const isDrawing = ref(false);

function paintCell(x: number, y: number) {
  if (currentTool.value === 'pen') {
    grid.value[x][y] = currentColor.value;
  } else if (currentTool.value === 'eraser') {
    grid.value[x][y] = EMPTY_COLOR;
  }
}

function startDraw(x: number, y: number) {
  if (currentTool.value === 'cursor') return;
  isDrawing.value = true;
  paintCell(x, y);
}

function moveDraw(x: number, y: number) {
  if (!isDrawing.value) return;
  paintCell(x, y);
}

function stopDraw() {
  isDrawing.value = false;
}

onMounted(() => {
  window.addEventListener('pointerup', stopDraw);
});

onMounted(() => {
  window.addEventListener('pointerup', stopDraw);
  const id = route.params.pictureId;
  if (typeof id === 'string' && id) {
    loadPicture(id);
  }
});
</script>