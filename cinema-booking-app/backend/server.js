const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.get('/api/screenings', (req, res) => {
  const screenings = db
    .prepare(`
      SELECT
        s.id,
        s.screening_date,
        s.screening_time,
        s.hall_name,
        s.price,
        s.rows_count,
        s.seats_per_row,
        m.title AS movie_title,
        m.description AS movie_description
      FROM screenings s
      JOIN movies m ON m.id = s.movie_id
      ORDER BY s.screening_date, s.screening_time
    `)
    .all();

  res.json(screenings);
});

app.get('/api/screenings/:id', (req, res) => {
  const screening = db
    .prepare(`
      SELECT
        s.id,
        s.screening_date,
        s.screening_time,
        s.hall_name,
        s.price,
        s.rows_count,
        s.seats_per_row,
        m.title AS movie_title,
        m.description AS movie_description
      FROM screenings s
      JOIN movies m ON m.id = s.movie_id
      WHERE s.id = ?
    `)
    .get(req.params.id);

  if (!screening) {
    return res.status(404).json({ error: 'Seans nie został znaleziony.' });
  }

  const occupiedSeats = db
    .prepare(`
      SELECT rs.row_number, rs.seat_number
      FROM reservation_seats rs
      JOIN reservations r ON r.id = rs.reservation_id
      WHERE r.screening_id = ?
    `)
    .all(req.params.id);

  res.json({ ...screening, occupied_seats: occupiedSeats });
});

app.get('/api/reservations', (req, res) => {
  const reservations = db
    .prepare(`
      SELECT
        r.id,
        r.guest_name,
        r.created_at,
        s.screening_date,
        s.screening_time,
        s.hall_name,
        m.title AS movie_title
      FROM reservations r
      JOIN screenings s ON s.id = r.screening_id
      JOIN movies m ON m.id = s.movie_id
      ORDER BY r.created_at DESC
    `)
    .all();

  const getSeats = db.prepare(`
    SELECT row_number, seat_number
    FROM reservation_seats
    WHERE reservation_id = ?
    ORDER BY row_number, seat_number
  `);

  const result = reservations.map((reservation) => ({
    ...reservation,
    seats: getSeats.all(reservation.id),
  }));

  res.json(result);
});

app.post('/api/reservations', (req, res) => {
  const { screening_id, guest_name, seats } = req.body;

  if (!screening_id || !guest_name || !seats || !Array.isArray(seats) || seats.length === 0) {
    return res.status(400).json({
      error: 'Wymagane pola: screening_id, guest_name oraz co najmniej jedno miejsce.',
    });
  }

  const screening = db
    .prepare('SELECT id, rows_count, seats_per_row FROM screenings WHERE id = ?')
    .get(screening_id);

  if (!screening) {
    return res.status(404).json({ error: 'Seans nie został znaleziony.' });
  }

  for (const seat of seats) {
    if (
      seat.row_number < 1 ||
      seat.row_number > screening.rows_count ||
      seat.seat_number < 1 ||
      seat.seat_number > screening.seats_per_row
    ) {
      return res.status(400).json({ error: 'Nieprawidłowe współrzędne miejsca.' });
    }
  }

  const occupiedCheck = db.prepare(`
    SELECT rs.row_number, rs.seat_number
    FROM reservation_seats rs
    JOIN reservations r ON r.id = rs.reservation_id
    WHERE r.screening_id = ?
      AND rs.row_number = ?
      AND rs.seat_number = ?
  `);

  for (const seat of seats) {
    const occupied = occupiedCheck.get(screening_id, seat.row_number, seat.seat_number);
    if (occupied) {
      return res.status(409).json({
        error: `Miejsce rząd ${seat.row_number}, miejsce ${seat.seat_number} jest już zajęte.`,
      });
    }
  }

  const createReservation = db.transaction(() => {
    const result = db
      .prepare('INSERT INTO reservations (screening_id, guest_name) VALUES (?, ?)')
      .run(screening_id, guest_name.trim());

    const reservationId = result.lastInsertRowid;

    const insertSeat = db.prepare(`
      INSERT INTO reservation_seats (reservation_id, row_number, seat_number)
      VALUES (?, ?, ?)
    `);

    for (const seat of seats) {
      insertSeat.run(reservationId, seat.row_number, seat.seat_number);
    }

    return reservationId;
  });

  try {
    const reservationId = createReservation();
    res.status(201).json({ id: reservationId, message: 'Rezerwacja została zapisana.' });
  } catch (error) {
    res.status(500).json({ error: 'Nie udało się zapisać rezerwacji.' });
  }
});

app.delete('/api/reservations/:id', (req, res) => {
  const result = db.prepare('DELETE FROM reservations WHERE id = ?').run(req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Rezerwacja nie została znaleziona.' });
  }

  res.json({ message: 'Rezerwacja została usunięta.' });
});

app.listen(PORT, () => {
  console.log(`Serwer API działa na http://localhost:${PORT}`);
});
