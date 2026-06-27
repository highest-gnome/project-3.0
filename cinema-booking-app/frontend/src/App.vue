<script setup>
import { ref, onMounted } from 'vue';
import ScreeningList from './components/ScreeningList.vue';
import SeatPicker from './components/SeatPicker.vue';
import ReservationsList from './components/ReservationsList.vue';
import { getScreenings, getReservations, deleteReservation } from './services/api.js';

const currentView = ref('home');
const selectedScreeningId = ref(null);
const screenings = ref([]);
const reservations = ref([]);
const loadingScreenings = ref(true);
const loadingReservations = ref(false);
const error = ref('');

async function loadScreenings() {
  loadingScreenings.value = true;
  error.value = '';
  try {
    screenings.value = await getScreenings();
  } catch (e) {
    error.value = e.message;
  } finally {
    loadingScreenings.value = false;
  }
}

async function loadReservations() {
  loadingReservations.value = true;
  try {
    reservations.value = await getReservations();
  } catch (e) {
    error.value = e.message;
  } finally {
    loadingReservations.value = false;
  }
}

function goToHome() {
  currentView.value = 'home';
  selectedScreeningId.value = null;
}

function goToReservations() {
  currentView.value = 'reservations';
  selectedScreeningId.value = null;
  loadReservations();
}

function selectScreening(id) {
  selectedScreeningId.value = id;
  currentView.value = 'seats';
}

async function handleDeleteReservation(id) {
  if (!confirm('Czy na pewno chcesz usunąć tę rezerwację?')) return;

  try {
    await deleteReservation(id);
    await loadReservations();
  } catch (e) {
    error.value = e.message;
  }
}

onMounted(() => {
  loadScreenings();
});
</script>

<template>
  <div>
    <header class="app-header">
      <div class="container header-inner">
        <div class="logo">
          <span class="logo-icon">🎬</span>
          <div>
            <h1>Cine<span>Rezerwacja</span></h1>
            <p class="tagline">Prosta aplikacja do rezerwacji miejsc w kinie</p>
          </div>
        </div>
        <nav class="nav-tabs">
          <button
            class="nav-tab"
            :class="{ active: currentView === 'home' || currentView === 'seats' }"
            @click="goToHome"
          >
            Seansy
          </button>
          <button
            class="nav-tab"
            :class="{ active: currentView === 'reservations' }"
            @click="goToReservations"
          >
            Rezerwacje
          </button>
        </nav>
      </div>
    </header>

    <main class="main-content">
      <div class="container">
        <div v-if="error" class="message message-error">{{ error }}</div>

        <template v-if="currentView === 'home'">
          <section class="hero">
            <h2>Wybierz seans i zarezerwuj miejsce</h2>
            <p>
              Przeglądaj aktualny repertuar, wybierz wolne miejsca w sali kinowej
              i zapisz rezerwację pod swoim imieniem.
            </p>
          </section>

          <h2 class="section-title">Dostępne seansy</h2>
          <p class="section-subtitle">Kliknij „Wybierz miejsca”, aby przejść do sali kinowej.</p>

          <div v-if="loadingScreenings" class="loading">Ładowanie seansów...</div>
          <ScreeningList
            v-else
            :screenings="screenings"
            @select="selectScreening"
          />
        </template>

        <template v-else-if="currentView === 'seats'">
          <SeatPicker
            :screening-id="selectedScreeningId"
            @back="goToHome"
            @reserved="loadScreenings"
          />
        </template>

        <template v-else-if="currentView === 'reservations'">
          <h2 class="section-title">Twoje rezerwacje</h2>
          <p class="section-subtitle">Lista zapisanych rezerwacji miejsc w kinie.</p>

          <ReservationsList
            :reservations="reservations"
            :loading="loadingReservations"
            @delete="handleDeleteReservation"
            @go-to-screenings="goToHome"
          />
        </template>
      </div>
    </main>

    <footer class="app-footer">
      <p>CineRezerwacja &copy; 2026 — Projekt informatyczny</p>
    </footer>
  </div>
</template>
