# EventHive – Event & Ticket Booking API

EventHive is a backend API for managing community events and ticket bookings. It allows users to register as attendees or organizers, browse events, create and manage events, book tickets, view booking history, and cancel bookings.

## Features

- User registration and login with JWT authentication.
- Password hashing using bcrypt.
- Role-based access control (Attendee and Organizer).
- Create, update, delete, search, and browse events.
- Book tickets with automatic price calculation.
- Automatic seat availability management.
- View personal booking history.
- Cancel bookings and restore available seats.
- PostgreSQL database with parameterized SQL queries.
- Centralized error handling.

## Technology Stack

- Node.js
- TypeScript
- Express.js 5
- PostgreSQL
- Neon
- bcrypt
- jsonwebtoken
- dotenv

## Live Deployment

**Live API URL:** `https://eventhive-rust.vercel.app`

**Base API URL:** `http://localhost:5500`

## Interview Video

`https://drive.google.com/file/d/1AyTnakg2OIrowRJtVjAiLDn8PGS83N61/view?usp=drivesdk`

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd eventHive-apis
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the root directory and add:

```env
PORT=5500
DATABASE_URL=your_postgresql_connection_url
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
```

See `.env.example` for the required environment variable structure.

### 4. Run the development server

```bash
npm run dev
```

The server will start at:

`http://localhost:5500`

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port |
| `DATABASE_URL` | PostgreSQL connection URL |
| `JWT_SECRET` | Secret used to sign and verify JWT tokens |
| `JWT_EXPIRES_IN` | JWT expiration time, for example `30d` |

## Authentication

Protected endpoints require a JWT token in the Authorization header.

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

The API also accepts the raw token:

```http
Authorization: YOUR_JWT_TOKEN
```

### User Roles

**Attendee**
- Register and log in.
- Browse and search events.
- Book tickets.
- View and cancel their own bookings.

**Organizer**
- All attendee permissions except booking their own events.
- Create, update, and delete their own events.
- Cannot book tickets for their own events.

---

# API Documentation



For local development, use:

`http://localhost:5500/api/v1`

## 1. Authentication APIs

### 1.1 Register User

- **Method:** POST
- **Endpoint:** `/auth/signup`
- **Access:** Public

**Request Body**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional. If omitted, it defaults to `attendee`. Accepted roles: `attendee`, `organizer`.

**Success Response – 201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Error Status:** `400` Validation Error, `409` Email already registered.

### 1.2 Login User

- **Method:** POST
- **Endpoint:** `/auth/login`
- **Access:** Public

**Request Body**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success Response – 200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "YOUR_JWT_TOKEN",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Error Status:** `400` Validation Error, `401` Invalid email or password.

---

## 2. Event APIs

### 2.1 Create Event

- **Method:** POST
- **Endpoint:** `/events`
- **Access:** Organizer only
- **Authentication:** Required

**Request Body**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success Response – 201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Status:** `400`, `401`, `403`.

### 2.2 Get All Events

- **Method:** GET
- **Endpoint:** `/events`
- **Access:** Public

Optional search:

`GET /events?search=TypeScript`

Search matches event titles and descriptions using case-insensitive partial matching. Events are ordered newest first.

**Success Response – 200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

### 2.3 Get Single Event

- **Method:** GET
- **Endpoint:** `/events/:id`
- **Access:** Public

Example:

`GET /events/1`

**Success Response – 200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Status:** `400`, `404`.

### 2.4 Update Event

- **Method:** PATCH
- **Endpoint:** `/events/:id`
- **Access:** The organizer who created the event
- **Authentication:** Required

**Request Body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Only the fields provided will be updated. At least one valid field is required.

When total seats change, available seats are recalculated based on confirmed tickets already sold. The new total cannot be less than the number of sold tickets. Price changes apply only to future bookings.

**Success Response – 200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Error Status:** `400`, `401`, `403`, `404`.

### 2.5 Delete Event

- **Method:** DELETE
- **Endpoint:** `/events/:id`
- **Access:** The organizer who created the event
- **Authentication:** Required

An event cannot be deleted if it has confirmed bookings. Cancelled bookings are removed with the event.

**Success Response – 200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Error Status:** `400`, `401`, `403`, `404`.

---

## 3. Booking APIs

### 3.1 Book Event Tickets

- **Method:** POST
- **Endpoint:** `/bookings`
- **Access:** Attendee or Organizer
- **Authentication:** Required

**Request Body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The API checks event availability, prevents organizers from booking their own events, calculates the total price, and updates available seats.

**Success Response – 201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Error Status:** `400`, `401`, `403`, `404`.

### 3.2 Get User Bookings

- **Method:** GET
- **Endpoint:** `/bookings`
- **Access:** Any authenticated user
- **Authentication:** Required

Returns only the logged-in user's bookings, newest first.

**Success Response – 200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

An empty result returns `200 OK` with `"data": []`.

**Error Status:** `401`.

### 3.3 Cancel Booking

- **Method:** PATCH
- **Endpoint:** `/bookings/:id/cancel`
- **Access:** The user who owns the booking
- **Authentication:** Required

Example:

`PATCH /bookings/1/cancel`

A booking cannot be cancelled if it is already cancelled or if the event has already started. Successful cancellation restores the booked seats.

**Success Response – 200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Error Status:** `400`, `401`, `403`, `404`, `409`.

---

## HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful GET, PATCH, or DELETE |
| 201 | Resource created successfully |
| 400 | Invalid input or business rule violation |
| 401 | Missing, expired, or invalid token |
| 403 | Insufficient permissions or ownership |
| 404 | Requested resource not found |
| 409 | Duplicate email or conflicting state |
| 500 | Unexpected server error |

## Project Architecture

```text
src/
├── config/
│   ├── db.ts
│   └── env.ts
├── middleware/
│   ├── auth.middleware.ts
│   └── error.middleware.ts
├── modules/
│   ├── auth/
│   │   ├── auth.route.ts
│   │   ├── auth.controller.ts
│   │   └── auth.service.ts
│   ├── event/
│   │   ├── event.route.ts
│   │   ├── event.controller.ts
│   │   └── event.service.ts
│   └── booking/
│       ├── booking.route.ts
│       ├── booking.controller.ts
│       └── booking.service.ts
├── app.ts
└── server.ts
```
## Database

EventHive uses **Neon PostgreSQL** as its hosted database with the native `pg` driver. Database operations use parameterized SQL queries to help prevent SQL injection.

The database contains three main tables:

- `users`
- `events`
- `bookings`

## Error Handling

The API uses centralized error-handling middleware and a custom `AppError` class. Validation errors include field-specific details, while unexpected server and database errors do not expose sensitive internal information.

## Author

**Sumaia Binta Asad**

- GitHub: https://github.com/sba5022
- LinkedIn: https://www.linkedin.com/in/sumaia-binta/

