<script setup>
defineProps({
  reservations: {
    type: Array,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['delete', 'go-to-screenings']);

function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatSeats(seats) {
  return seats
    .map((s) => `R${s.row_number}/M${s.seat_number}`)
    .join(', ');
}
</script>

<template>
  <div>
    <div v-if="loading" class="loading">Ładowanie rezerwacji...</div>

    <div v-else-if="reservations.length === 0" class="empty-state">
      <p>Brak zapisanych rezerwacji.</p>
      <button class="btn btn-primary" style="width: auto" @click="emit('go-to-screenings')">
        Przejdź do seansów
      </button>
    </div>

    <div v-else class="reservations-list">
      <article v-for="reservation in reservations" :key="reservation.id" class="reservation-card">
        <div>
          <h4>{{ reservation.movie_title }}</h4>
          <div class="reservation-details">
            <p>📅 {{ formatDate(reservation.screening_date) }} · 🕐 {{ reservation.screening_time }}</p>
            <p>🎬 {{ reservation.hall_name }}</p>
            <p>💺 Miejsca: {{ formatSeats(reservation.seats) }}</p>
            <p class="reservation-guest">👤 {{ reservation.guest_name }}</p>
          </div>
        </div>
        <button class="btn btn-danger" @click="emit('delete', reservation.id)">
          Usuń
        </button>
      </article>
    </div>
  </div>
</template>
