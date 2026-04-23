# Event Booking System (Spring Boot + React)

This is a full-stack event booking platform with:

- Backend: Spring Boot REST API
- Frontend: React + Vite dashboard

## Features

- Create and list events
- Book tickets for events
- Prevent overbooking with transactional seat reservation
- H2 in-memory database for quick local testing
- Actuator health and metrics endpoints

## Tech Stack

- Backend:
  - Java 21
  - Spring Boot 3
  - Spring Web + Spring Data JPA
  - H2 Database
- Frontend:
  - React
  - Vite

## Run Locally

### 1. Start Backend

1. Ensure Java 21+ and Maven are installed.
2. From project root:

```bash
mvn spring-boot:run
```

Server starts at `http://localhost:8080`.

### 2. Start Frontend

From project root:

```bash
cd frontend
npm install
npm run dev
```

Frontend starts at `http://localhost:5173` and proxies `/api` calls to the backend.

## APIs

### Create Event

- `POST /api/events`

Sample body:

```json
{
  "name": "Rock Night",
  "description": "Live music event",
  "venue": "City Arena",
  "eventDateTime": "2026-08-15T19:30:00",
  "totalSeats": 500
}
```

### List Events

- `GET /api/events`

### Get Event

- `GET /api/events/{id}`

### Book Tickets

- `POST /api/bookings`

Sample body:

```json
{
  "eventId": 1,
  "customerName": "Aarav",
  "customerEmail": "aarav@example.com",
  "quantity": 2
}
```

### List Bookings

- `GET /api/bookings`

## Notes for Peak Traffic

Seat reservation uses a database transaction with pessimistic row locking so concurrent requests do not oversell tickets.
