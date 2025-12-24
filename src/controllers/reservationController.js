import pool from '../config/db.js';
import generateId from '../utils/idGenerator.js';

// Get Event Summary
export const getSummary = async (req, res) => {
  try {
    const [events] = await pool.query(
      'SELECT * FROM events WHERE event_id = ?',
      ['node-meetup-2025']
    );

    if (!events.length) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const e = events[0];
    res.json({
      eventId: e.event_id,
      name: e.name,
      totalSeats: e.total_seats,
      availableSeats: e.available_seats,
      reservationCount: e.total_seats - e.available_seats,
      version: e.version
    });
  } catch (error) {
    console.error('Error fetching event summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Reserve Seats
export const reserveSeats = async (req, res) => {
  const { partnerId, seats } = req.body;

  // Validation
  if (!partnerId || typeof partnerId !== 'string' || partnerId.trim() === '') {
    return res.status(400).json({ error: 'Valid partnerId is required' });
  }

  if (!seats || typeof seats !== 'number' || !Number.isInteger(seats) || seats <= 0 || seats > 10) {
    return res.status(400).json({ error: 'Seats must be an integer between 1 and 10' });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Lock the event row (optimistic concurrency control)
    const [events] = await connection.query(
      'SELECT * FROM events WHERE event_id = ? FOR UPDATE',
      ['node-meetup-2025']
    );

    if (events.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Event not found' });
    }

    const event = events[0];

    // Check seat availability
    if (event.available_seats < seats) {
      await connection.rollback();
      return res.status(409).json({ error: 'Not enough seats left' });
    }

    // Create reservation
    const reservationId = generateId();
    await connection.query(
      'INSERT INTO reservations (reservation_id, event_id, partner_id, seats, status) VALUES (?, ?, ?, ?, ?)',
      [reservationId, 'node-meetup-2025', partnerId, seats, 'confirmed']
    );

    // Update event seats and version
    await connection.query(
      'UPDATE events SET available_seats = available_seats - ?, version = version + 1 WHERE event_id = ?',
      [seats, 'node-meetup-2025']
    );

    await connection.commit();

    res.status(201).json({
      reservationId,
      seats,
      status: 'confirmed'
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Error creating reservation:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Cancel Reservation
export const cancelReservation = async (req, res) => {
  const { reservationId } = req.params;

  // Validate reservationId
  if (!reservationId || reservationId.trim() === '') {
    return res.status(400).json({ error: 'Valid reservationId is required' });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Find the reservation
    const [rows] = await connection.query(
      'SELECT * FROM reservations WHERE reservation_id = ? FOR UPDATE',
      [reservationId]
    );

    if (!rows.length || rows[0].status === 'cancelled') {
      await connection.rollback();
      return res.status(404).json({ error: 'Reservation not found' });
    }

    const r = rows[0];

    // Update reservation status
    await connection.query(
      'UPDATE reservations SET status = ? WHERE reservation_id = ?',
      ['cancelled', reservationId]
    );

    // Return seats to pool
    await connection.query(
      'UPDATE events SET available_seats = available_seats + ?, version = version + 1 WHERE event_id = ?',
      [r.seats, r.event_id]
    );

    await connection.commit();
    res.status(204).send();

  } catch (err) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Error cancelling reservation:', err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};
