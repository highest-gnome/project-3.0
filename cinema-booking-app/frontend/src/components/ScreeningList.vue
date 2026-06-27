<script setup>
defineProps({
  screenings: {
    type: Array,
    required: true,
  },
});

const emit = defineEmits(['select']);

function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('pl-PL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatPrice(price) {
  return price.toFixed(2).replace('.', ',') + ' zł';
}
</script>

<template>
  <div class="screenings-grid">
    <article v-for="screening in screenings" :key="screening.id" class="screening-card">
      <h3>{{ screening.movie_title }}</h3>
      <div class="screening-meta">
        <span>📅 {{ formatDate(screening.screening_date) }}</span>
        <span>🕐 {{ screening.screening_time }}</span>
        <span>🎬 {{ screening.hall_name }}</span>
      </div>
      <div class="screening-price">{{ formatPrice(screening.price) }}</div>
      <button class="btn btn-primary" @click="emit('select', screening.id)">
        Wybierz miejsca
      </button>
    </article>
  </div>
</template>
