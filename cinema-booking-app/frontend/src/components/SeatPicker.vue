<script setup>
import { ref, computed, onMounted } from 'vue';
import { getScreening, createReservation } from '../services/api.js';

const props = defineProps({
  screeningId: {
    type: Number,
    required: true,
  },
});

const emit = defineEmits(['back', 'reserved']);

const screening = ref(null);
const selectedSeats = ref([]);
const guestName = ref('');
const loading = ref(true);
const submitting = ref(false);
const error = ref('');
const success = ref('');

const occupiedSet = computed(() => {
  if (!screening.value) return new Set();
  return new Set(
    screening.value.occupied_seats.map((s) => `${s.row_number}-${s.seat_number}`)
  );
});

const selectedSeatsLabel = computed(() => {
  if (selectedSeats.value.length === 0) return 'Nie wybrano miejsc';
  return selectedSeats.value
    .map((s) => `Rząd ${s.row_number}, miejsce ${s.seat_number}`)
    .join('; ');
});

const totalPrice = computed(() => {
  if (!screening.value) return 0;
  return (selectedSeats.value.length * screening.value.price).toFixed(2).replace('.', ',');
});

onMounted(async () => {
  try {
    screening.value = await getScreening(props.screeningId);
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
});

function isOccupied(row, seat) {
  return occupiedSet.value.has(`${row}-${seat}`);
}

function isSelected(row, seat) {
  return selectedSeats.value.some((s) => s.row_number === row && s.seat_number === seat);
}

function toggleSeat(row, seat) {
  if (isOccupied(row, seat)) return;

  const index = selectedSeats.value.findIndex(
    (s) => s.row_number === row && s.seat_number === seat
  );

  if (index >= 0) {
    selectedSeats.value.splice(index, 1);
  } else {
    selectedSeats.value.push({ row_number: row, seat_number: seat });
  }

  error.value = '';
}

async function submitReservation() {
  if (selectedSeats.value.length === 0) {
    error.value = 'Wybierz co najmniej jedno miejsce.';
    return;
  }

  if (!guestName.value.trim()) {
    error.value = 'Podaj nazwę rezerwacji (np. imię i nazwisko).';
    return;
  }

  submitting.value = true;
  error.value = '';
  success.value = '';

  try {
    await createReservation({
      screening_id: props.screeningId,
      guest_name: guestName.value.trim(),
      seats: selectedSeats.value,
    });

    success.value = 'Rezerwacja została zapisana!';
    selectedSeats.value = [];
    guestName.value = '';

    screening.value = await getScreening(props.screeningId);
    emit('reserved');
  } catch (e) {
    error.value = e.message;
  } finally {
    submitting.value = false;
  }
}

function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
</script>

<template>
  <div class="seat-picker">
    <button class="back-link" @click="emit('back')">← Wróć do listy seansów</button>

    <div v-if="loading" class="loading">Ładowanie sali kinowej...</div>

    <template v-else-if="screening">
      <div class="screening-info">
        <h3>{{ screening.movie_title }}</h3>
        <p>
          {{ formatDate(screening.screening_date) }} · {{ screening.screening_time }} ·
          {{ screening.hall_name }} · {{ screening.price.toFixed(2).replace('.', ',') }} zł / bilet
        </p>
      </div>

      <div v-if="error" class="message message-error">{{ error }}</div>
      <div v-if="success" class="message message-success">{{ success }}</div>

      <div class="screen-label">Ekran</div>

      <div class="seat-legend">
        <div class="legend-item">
          <div class="legend-box free"></div>
          <span>Wolne</span>
        </div>
        <div class="legend-item">
          <div class="legend-box selected"></div>
          <span>Wybrane</span>
        </div>
        <div class="legend-item">
          <div class="legend-box occupied"></div>
          <span>Zajęte</span>
        </div>
      </div>

      <div class="seat-grid">
        <div
          v-for="row in screening.rows_count"
          :key="row"
          class="seat-row"
        >
          <span class="row-label">{{ row }}</span>
          <button
            v-for="seat in screening.seats_per_row"
            :key="seat"
            class="seat"
            :class="{
              occupied: isOccupied(row, seat),
              selected: isSelected(row, seat),
            }"
            :disabled="isOccupied(row, seat)"
            :title="`Rząd ${row}, miejsce ${seat}`"
            @click="toggleSeat(row, seat)"
          >
            {{ seat }}
          </button>
        </div>
      </div>

      <div class="reservation-form">
        <p class="selected-seats-info">
          Wybrane miejsca: <strong>{{ selectedSeatsLabel }}</strong>
          <span v-if="selectedSeats.length > 0">
            · Łącznie: <strong>{{ totalPrice }} zł</strong>
          </span>
        </p>

        <label for="guest-name">Nazwa rezerwacji (imię i nazwisko)</label>
        <input
          id="guest-name"
          v-model="guestName"
          type="text"
          placeholder="np. Jan Kowalski"
          maxlength="100"
        />

        <div class="form-actions">
          <button
            class="btn btn-primary"
            :disabled="submitting || selectedSeats.length === 0"
            @click="submitReservation"
          >
            {{ submitting ? 'Zapisywanie...' : 'Zarezerwuj' }}
          </button>
          <button class="btn btn-secondary" @click="emit('back')">Anuluj</button>
        </div>
      </div>
    </template>
  </div>
</template>
