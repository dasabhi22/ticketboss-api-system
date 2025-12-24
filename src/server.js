import express from 'express';
import dotenv from 'dotenv';
import seedEvent from './services/seedDataService.js';
import reservationRoutes from './routes/reservationRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Routes
app.use(reservationRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'TicketBoss API is running' });
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize and start server
async function startServer() {
  try {
    await seedEvent();
    app.listen(PORT, () => {
      console.log(`TicketBoss API running on http://localhost:${PORT}`);
      console.log(`Event Summary: GET http://localhost:${PORT}/reservations`);
      console.log(`Reserve Seats: POST http://localhost:${PORT}/reservations`);
      console.log(`Cancel Reservation: DELETE http://localhost:${PORT}/reservations/:id`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();