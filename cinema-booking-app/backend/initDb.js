const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'cinema.db');

if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
}

const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE movies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT
  );

  CREATE TABLE screenings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    movie_id INTEGER NOT NULL,
    screening_date TEXT NOT NULL,
    screening_time TEXT NOT NULL,
    hall_name TEXT NOT NULL,
    price REAL NOT NULL,
    rows_count INTEGER NOT NULL DEFAULT 6,
    seats_per_row INTEGER NOT NULL DEFAULT 8,
    FOREIGN KEY (movie_id) REFERENCES movies(id)
  );

  CREATE TABLE reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    screening_id INTEGER NOT NULL,
    guest_name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (screening_id) REFERENCES screenings(id) ON DELETE CASCADE
  );

  CREATE TABLE reservation_seats (
    reservation_id INTEGER NOT NULL,
    row_number INTEGER NOT NULL,
    seat_number INTEGER NOT NULL,
    PRIMARY KEY (reservation_id, row_number, seat_number),
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE
  );
`);

const insertMovie = db.prepare(
  'INSERT INTO movies (title, description) VALUES (?, ?)'
);

const insertScreening = db.prepare(`
  INSERT INTO screenings (movie_id, screening_date, screening_time, hall_name, price, rows_count, seats_per_row)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const movies = [
  ['Inception', 'Thriller science-fiction o snach i rzeczywistości.'],
  ['Interstellar', 'Epicka podróż kosmiczna w poszukiwaniu nowego domu dla ludzkości.'],
  ['The Dark Knight', 'Batman staje do walki z Jokerem w Gotham City.'],
  ['Dune: Part Two', 'Kontynuacja historii Paula Atreidesa na planecie Arrakis.'],
  ['Oppenheimer', 'Biografia naukowca stojącego za stworzeniem bomby atomowej.'],
];

const movieIds = movies.map((movie) => insertMovie.run(...movie).lastInsertRowid);

const screenings = [
  [movieIds[0], '2026-07-01', '18:00', 'Sala 1', 32.0],
  [movieIds[0], '2026-07-01', '21:00', 'Sala 2', 32.0],
  [movieIds[1], '2026-07-02', '17:30', 'Sala 1', 35.0],
  [movieIds[2], '2026-07-02', '20:00', 'Sala 3', 30.0],
  [movieIds[3], '2026-07-03', '19:00', 'Sala 2', 38.0],
  [movieIds[4], '2026-07-03', '21:30', 'Sala 1', 36.0],
  [movieIds[1], '2026-07-04', '16:00', 'Sala 3', 35.0],
  [movieIds[3], '2026-07-04', '20:30', 'Sala 2', 38.0],
];

screenings.forEach((screening) => insertScreening.run(...screening, 6, 8));

console.log('Baza danych zainicjalizowana pomyślnie.');
console.log(`Dodano ${movies.length} filmów i ${screenings.length} seansów.`);

db.close();
