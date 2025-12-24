// Import Express framework
import express from 'express';

// Import controller functions that handle reservation logic
import {
  getSummary,        // Function to get a summary of all reservations
  reserveSeats,      // Function to reserve seats
  cancelReservation  // Function to cancel a reservation by ID
} from '../controllers/reservationController.js';

// Create a new router instance from Express
const router = express.Router();

// Route to fetch a summary of all reservations
router.get('/reservations', getSummary);

// Route to create a new reservation (reserve seats)
router.post('/reservations', reserveSeats);

// Route to cancel a specific reservation by reservationId
router.delete('/reservations/:reservationId', cancelReservation);

export default router;
