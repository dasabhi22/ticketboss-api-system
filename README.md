# TicketBoss - Event Ticketing API

A real-time event ticketing API with optimistic concurrency control for seat reservations, built with Node.js, Express, and MySQL.

## Features

- **Real-time Seat Reservation**: Instant accept/deny responses with no queuing
- **Optimistic Concurrency Control**: Prevents overselling using row-level locking and versioning
- **Transaction-Based Updates**: Ensures data consistency across operations
- **Input Validation**: Comprehensive validation for all endpoints
- **Maximum Seat Limit**: 10 seats per reservation to prevent bulk hoarding
- **Reservation Cancellation**: Automatic seat return to available pool
- **RESTful API Design**: Clean, intuitive endpoint structure

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Connection Pool**: mysql2 with promise support
- **Architecture**: MVC Pattern (Model-View-Controller)

## Prerequisites

- Node.js (v14 or higher)
- MySQL (via XAMPP, MAMP, or standalone installation)
- npm or yarn package manager

## Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/ticketboss.git
cd ticketboss
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup MySQL Database

Start your MySQL server, then create the database and tables:

```sql
-- Create database
CREATE DATABASE ticketboss;
USE ticketboss;

-- Create events table
CREATE TABLE events (
  id INT PRIMARY KEY AUTO_INCREMENT,
  event_id VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  total_seats INT NOT NULL,
  available_seats INT NOT NULL,
  version INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create reservations table
CREATE TABLE reservations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  reservation_id VARCHAR(100) UNIQUE NOT NULL,
  event_id VARCHAR(100) NOT NULL,
  partner_id VARCHAR(100) NOT NULL,
  seats INT NOT NULL,
  status ENUM('confirmed', 'cancelled') DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(event_id)
);

-- Create indexes for performance
CREATE INDEX idx_event_id ON reservations(event_id);
CREATE INDEX idx_reservation_id ON reservations(reservation_id);
CREATE INDEX idx_status ON reservations(status);
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=ticketboss
PORT=3000
```

### 5. Start the Server

**Development mode** (with auto-restart):
```bash
npm run dev
```

**Production mode**:
```bash
npm start
```

You should see:
```
✅ Event seeded successfully
   TicketBoss API running on http://localhost:3000
```

## API Documentation

### Base URL
```
http://localhost:3000
```

### Endpoints

---

#### 1. Health Check
Check if the API is running.

**Endpoint**: `GET /health`

**Response** (200 OK):
```json
{
  "status": "OK",
  "message": "TicketBoss API is running"
}
```

---

#### 2. Get Event Summary
Retrieve current event status and seat availability.

**Endpoint**: `GET /reservations`

**Response** (200 OK):
```json
{
  "eventId": "node-meetup-2025",
  "name": "Node.js Meet-up",
  "totalSeats": 500,
  "availableSeats": 495,
  "reservationCount": 5,
  "version": 1
}
```

**Response Fields**:
- `eventId`: Unique event identifier
- `name`: Event name
- `totalSeats`: Total seats available for the event
- `availableSeats`: Current number of unreserved seats
- `reservationCount`: Number of seats currently reserved
- `version`: Optimistic lock version (increments with each update)

---

#### 3. Reserve Seats
Create a new seat reservation.

**Endpoint**: `POST /reservations`

**Request Headers**:
```
Content-Type: application/json
```

**Request Body**:
```json
{
  "partnerId": "abc-corp",
  "seats": 3
}
```

**Request Fields**:
- `partnerId` (string, required): Unique identifier for the partner
- `seats` (integer, required): Number of seats to reserve (1-10)

**Success Response** (201 Created):
```json
{
  "reservationId": "1703345678123-abc123xyz",
  "seats": 3,
  "status": "confirmed"
}
```

**Error Responses**:

- **400 Bad Request** - Invalid input:
```json
{
  "error": "Seats must be an integer between 1 and 10"
}
```
or
```json
{
  "error": "Valid partnerId is required"
}
```

- **409 Conflict** - Not enough seats available:
```json
{
  "error": "Not enough seats left"
}
```

- **404 Not Found** - Event not found:
```json
{
  "error": "Event not found"
}
```

---

#### 4. Cancel Reservation
Cancel an existing reservation and return seats to the pool.

**Endpoint**: `DELETE /reservations/:reservationId`

**URL Parameters**:
- `reservationId` (string, required): The reservation ID to cancel

**Success Response** (204 No Content):
- Empty body with 204 status code

**Error Responses**:

- **404 Not Found** - Reservation not found or already cancelled:
```json
{
  "error": "Reservation not found"
}
```

- **400 Bad Request** - Invalid reservation ID:
```json
{
  "error": "Valid reservationId is required"
}
```

---

## Testing the API

### Using cURL

**Get Event Summary**:
```bash
curl http://localhost:3000/reservations
```

**Reserve Seats**:
```bash
curl -X POST http://localhost:3000/reservations \
  -H "Content-Type: application/json" \
  -d '{"partnerId": "partner-123", "seats": 5}'
```

**Cancel Reservation**:
```bash
curl -X DELETE http://localhost:3000/reservations/1703345678123-abc123xyz
```

### Using Thunder Client / Postman

1. Install Thunder Client extension in VS Code
2. Create a new request
3. Set the method (GET, POST, DELETE)
4. Enter the endpoint URL
5. For POST requests, add JSON body in the Body tab
6. Click Send

## Project Structure

```
ticketboss/
├── src/
│   ├── config/
│   │   └── db.js                    # Database connection pool
│   ├── controllers/
│   │   └── reservationController.js  # Business logic & request handlers
│   ├── routes/
│   │   └── reservationRoutes.js      # API endpoint definitions
│   ├── services/
│   │   └── seedDataService.js        # Event bootstrap service
│   ├── utils/
│   │   └── idGenerator.js            # Helper functions
│   └── server.js                     # Application entry point
├── .env                              # Environment variables (not in repo)
├── .env.example                      # Environment template
├── .gitignore                        # Git ignore rules
├── package.json                      # Dependencies and scripts
└── README.md                         # This file
```

## Architecture & Technical Decisions

### MVC Pattern
The application follows the Model-View-Controller pattern:
- **Routes**: Define API endpoints and map to controllers
- **Controllers**: Handle business logic and coordinate between services
- **Services**: Manage complex operations like database seeding
- **Config**: Centralize configuration (database connection)
- **Utils**: Reusable helper functions

### Optimistic Concurrency Control
Prevents race conditions and overselling through multiple mechanisms:

1. **Row-Level Locking (`FOR UPDATE`)**:
   - Locks the event row during transactions
   - Forces concurrent requests to wait in queue
   - Ensures atomic read-modify-write operations

2. **Version Field**:
   - Incremented on every update
   - Tracks number of modifications
   - Enables detection of concurrent modifications

3. **Database Transactions**:
   - All operations wrapped in transactions
   - Automatic rollback on errors
   - Ensures data consistency



### Database Design

**Events Table**:
- Stores event information with denormalized `available_seats` for performance
- `version` field enables optimistic locking
- Indexes on primary key for fast lookups

**Reservations Table**:
- Tracks all reservations with partner information
- Foreign key relationship ensures referential integrity
- Status field allows soft deletion (cancelled reservations kept for audit)
- Indexes on `event_id`, `reservation_id`, and `status` optimize queries

### Error Handling Strategy

1. **Input Validation**: All inputs validated before processing
2. **Transaction Rollback**: Automatic rollback on any error
3. **Connection Management**: Guaranteed connection release via `finally` blocks
4. **Proper HTTP Status Codes**:
   - 200: Successful GET
   - 201: Resource created
   - 204: Successful DELETE (no content)
   - 400: Bad request (validation error)
   - 404: Resource not found
   - 409: Conflict (business rule violation)
   - 500: Internal server error

### Scalability Considerations

- **Connection Pooling**: Reuses database connections for efficiency
- **Prepared Statements**: Protects against SQL injection and improves performance
- **Stateless Design**: Can be horizontally scaled behind a load balancer
- **Indexed Queries**: Strategic indexes reduce query time
- **Transaction Isolation**: Prevents race conditions without sacrificing throughput

## Edge Cases Handled

✅ **Concurrent Reservations**: Row-level locking prevents race conditions  
✅ **Overselling Prevention**: Transaction-based seat deduction ensures accuracy  
✅ **Invalid Input**: Comprehensive validation (type, range, empty strings)  
✅ **Float Numbers**: Only integers accepted for seat counts  
✅ **Double Cancellation**: Status check prevents refunding seats twice  
✅ **Non-existent Reservations**: Proper 404 responses  
✅ **Database Failures**: Transaction rollback and error handling  
✅ **Connection Pool Exhaustion**: Automatic pool management with release  
✅ **Zero/Negative Seats**: Validation rejects invalid quantities  
✅ **Excessive Seats (>10)**: Per-request limit enforcement  
✅ **Missing/Empty Partner ID**: Required field validation  
✅ **Invalid Routes**: 404 handler for undefined endpoints  
✅ **Null Connection Handling**: Safe connection management  

## Assumptions

- Single event system (node-meetup-2025) - easily extensible to multiple events
- Partner IDs provided by external systems and assumed valid
- Maximum 10 seats per reservation prevents bulk hoarding
- No authentication/authorization required (MVP scope)
- Reservations are final once confirmed (no seat modifications)
- Cancelled reservations remain in database for audit purposes
- System clock is reliable for timestamp generation
- Network is reliable for request/response


## Testing

All endpoints have been tested with the following scenarios:

- ✅ Valid reservation creation
- ✅ Seat deduction verification
- ✅ Invalid input rejection (zero, negative, float, >10, missing fields)
- ✅ Overselling prevention
- ✅ Successful cancellation
- ✅ Seat return verification
- ✅ Double cancellation prevention
- ✅ Non-existent reservation handling
- ✅ Concurrent request handling
- ✅ Database consistency verification

## Troubleshooting

**Issue**: Cannot connect to MySQL
- ✅ Ensure MySQL server is running
- ✅ Verify `.env` credentials are correct
- ✅ Check database `ticketboss` exists

**Issue**: Port 3000 already in use
- ✅ Change `PORT` in `.env` to another port (e.g., 3001)
- ✅ Or stop the process using port 3000

**Issue**: Tables don't exist
- ✅ Run the SQL commands in MySQL to create tables
- ✅ Verify you're connected to the correct database

**Issue**: Event not seeding
- ✅ Check server logs for errors
- ✅ Verify database connection is successful
- ✅ Ensure tables exist before starting server

## License

MIT

---

**Author**: Abhiraj Das
**GitHub**: https://github.com/dasabhi22
**Created**: December 2024  
**Challenge**: TicketBoss Event Ticketing API