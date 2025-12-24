import pool from '../config/db.js'; // DB connection pool

async function seedEvent() { // Seed the events table with a default event if missing
  const connection = await pool.getConnection(); // acquire a connection from the pool
  try {
    // check if the event already exists
    const [rows] = await connection.query(
      'SELECT * FROM events WHERE event_id = ?',
      ['node-meetup-2025']
    );

    if (rows.length === 0) {
      // insert the initial event record
      await connection.query(
        'INSERT INTO events (event_id, name, total_seats, available_seats, version) VALUES (?, ?, ?, ?, ?)',
        ['node-meetup-2025', 'Node.js Meet-up', 500, 500, 0]
      );
      console.log('✅ Event seeded'); // confirm seeding
    }
  } finally {
    connection.release(); // always release the connection back to the pool
  }
}

export default seedEvent;
