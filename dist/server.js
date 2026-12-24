
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/server.ts
import dotenv2 from "dotenv";

// src/app.ts
import express from "express";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
dotenv.config();
var env = {
  PORT: Number(process.env.PORT) || 5500,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d"
};
if (!env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing");
}
if (!env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}
var env_default = env;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.DATABASE_URL
});
pool.on("connect", () => {
  console.log("Connected to PostgreSQL");
});
pool.on("error", (error) => {
  console.error("Unexpected database error:", error);
});
var db_default = pool;

// src/middleware/error.middleware.ts
var AppError = class extends Error {
  statusCode;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
};
var errorHandler = (error, req, res, next) => {
  console.error("Error:", error.message);
  const statusCode = error.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? "Internal Server Error" : error.message
  });
};

// src/modules/auth/auth.service.ts
var signupUser = async (userData) => {
  const {
    name,
    email,
    password,
    role = "attendee"
  } = userData;
  const existingUser = await db_default.query(
    "SELECT id FROM users WHERE email = $1",
    [email]
  );
  if (existingUser.rows.length > 0) {
    throw Object.assign(new Error("Email already exists"), {
      statusCode: 409
    });
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const result = await db_default.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashedPassword, role]
    );
    return result.rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError("Email already exists", 409);
    }
    throw error;
  }
};
var loginUser = async (email, password) => {
  const result = await db_default.query(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }
  const isPasswordMatched = await bcrypt.compare(
    password,
    user.password
  );
  if (!isPasswordMatched) {
    throw Object.assign(
      new Error("Invalid email or password"),
      { statusCode: 401 }
    );
  }
  const secret = env_default.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role
    },
    secret,
    {
      expiresIn: env_default.JWT_EXPIRES_IN
    }
  );
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  signupUser,
  loginUser
};

// src/modules/auth/auth.controller.ts
var signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: [
          {
            field: "body",
            message: "Request body must be an object"
          }
        ]
      });
    }
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== "string" || password.length < 8 || role !== void 0 && !["attendee", "organizer"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: [
          {
            field: "signup",
            message: "Please provide valid signup information. Password must be at least 8 characters."
          }
        ]
      });
    }
    const user = await authService.signupUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role
    });
    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal Server Error"
    });
  }
};
var login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: [
          {
            field: "email/password",
            message: "Email and password are required"
          }
        ]
      });
    }
    const result = await authService.loginUser(
      email.trim().toLowerCase(),
      password
    );
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal Server Error"
    });
  }
};
var authController = {
  signup,
  login
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signup);
router.post("/login", authController.login);
var auth_route_default = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEvent = async (eventData, organizerId) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = eventData;
  const result = await db_default.query(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEvents = async (search) => {
  let query = `
    SELECT *
    FROM events
  `;
  const values = [];
  if (search) {
    query += `
      WHERE title ILIKE $1
      OR description ILIKE $1
    `;
    values.push(`%${search}%`);
  }
  query += ` ORDER BY created_at DESC`;
  const result = await db_default.query(query, values);
  return result.rows;
};
var getSingleEvent = async (eventId) => {
  const result = await db_default.query(
    `SELECT
      events.*,
      json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer
    FROM events
    JOIN users ON events.organizer_id = users.id
    WHERE events.id = $1`,
    [eventId]
  );
  if (result.rows.length === 0) {
    throw new AppError("Event not found", 404);
  }
  return result.rows[0];
};
var updateEvent = async (eventId, organizerId, eventData) => {
  const client = await db_default.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }
    const event = eventResult.rows[0];
    if (event.organizer_id !== organizerId) {
      throw new AppError(
        "You are not allowed to update this event",
        403
      );
    }
    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price"
    ];
    const setClauses = [];
    const values = [];
    for (const field of allowedFields) {
      const value = eventData[field];
      if (value !== void 0) {
        values.push(value);
        setClauses.push(`${field} = $${values.length}`);
      }
    }
    if (setClauses.length === 0) {
      throw new AppError("At least one field is required to update", 400);
    }
    if (eventData.total_seats !== void 0) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1
         AND status = 'confirmed'`,
        [eventId]
      );
      const sold = Number(soldResult.rows[0].sold);
      if (eventData.total_seats < sold) {
        throw new AppError(
          "Total seats cannot be less than already booked tickets",
          400
        );
      }
      values.push(eventData.total_seats - sold);
      setClauses.push(`available_seats = $${values.length}`);
    }
    values.push(/* @__PURE__ */ new Date());
    setClauses.push(`updated_at = $${values.length}`);
    values.push(eventId);
    values.push(organizerId);
    const updateQuery = `
      UPDATE events
      SET ${setClauses.join(", ")}
      WHERE id = $${values.length - 1}
      AND organizer_id = $${values.length}
      RETURNING *
    `;
    const result = await client.query(updateQuery, values);
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var deleteEvent = async (eventId, organizerId) => {
  const client = await db_default.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }
    const event = eventResult.rows[0];
    if (Number(event.organizer_id) !== organizerId) {
      throw new AppError(
        "You are not allowed to delete this event",
        403
      );
    }
    const bookingResult = await client.query(
      `SELECT id
       FROM bookings
       WHERE event_id = $1
       AND status = 'confirmed'
       LIMIT 1`,
      [eventId]
    );
    if (bookingResult.rows.length > 0) {
      throw new AppError(
        "Cannot delete an event with confirmed bookings",
        400
      );
    }
    await client.query(
      `DELETE FROM events WHERE id = $1`,
      [eventId]
    );
    await client.query("COMMIT");
    return null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/modules/event/event.controller.ts
var isValidDate = (value) => {
  return typeof value === "string" && value.trim() !== "" && !Number.isNaN(Date.parse(value));
};
var validateEventData = (body, isUpdate = false) => {
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AppError("Request body must be an object", 400);
  }
  if (isUpdate) {
    const suppliedFields = Object.keys(body);
    if (suppliedFields.length === 0) {
      throw new AppError(
        "At least one field is required",
        400
      );
    }
    const invalidFields = suppliedFields.filter(
      (field) => !allowedFields.includes(field)
    );
    if (invalidFields.length > 0) {
      throw new AppError(
        `Invalid fields: ${invalidFields.join(", ")}`,
        400
      );
    }
  }
  const requiredFields = isUpdate ? Object.keys(body) : allowedFields;
  for (const field of requiredFields) {
    const value = body[field];
    if (value === void 0 || value === null || value === "") {
      throw new AppError(`${field} is required`, 400);
    }
    if (["title", "description", "category", "location"].includes(field) && (typeof value !== "string" || !value.trim())) {
      throw new AppError(
        `${field} must be a non-empty string`,
        400
      );
    }
    if (field === "date" && !isValidDate(value)) {
      throw new AppError(
        "Please provide a valid date and time",
        400
      );
    }
    if (field === "total_seats" && (!Number.isInteger(value) || value <= 0)) {
      throw new AppError(
        "total_seats must be a positive integer",
        400
      );
    }
    if (field === "price" && (typeof value !== "number" || !Number.isFinite(value) || value < 0)) {
      throw new AppError(
        "price must be a number greater than or equal to 0",
        400
      );
    }
  }
};
var getValidEventId = (id) => {
  if (typeof id !== "string" || id.trim() === "") {
    throw new AppError("Invalid event ID", 400);
  }
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError("Invalid event ID", 400);
  }
  return eventId;
};
var createEvent2 = async (req, res) => {
  validateEventData(req.body);
  const event = await eventService.createEvent(
    req.body,
    req.user.id
  );
  return res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event
  });
};
var getAllEvents2 = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : void 0;
  const events = await eventService.getAllEvents(search);
  return res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events
  });
};
var getSingleEvent2 = async (req, res) => {
  const eventId = getValidEventId(req.params.id);
  const event = await eventService.getSingleEvent(eventId);
  return res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event
  });
};
var updateEvent2 = async (req, res) => {
  validateEventData(req.body, true);
  const eventId = getValidEventId(req.params.id);
  const event = await eventService.updateEvent(
    eventId,
    req.user.id,
    req.body
  );
  return res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event
  });
};
var deleteEvent2 = async (req, res) => {
  const eventId = getValidEventId(req.params.id);
  await eventService.deleteEvent(
    eventId,
    req.user.id
  );
  return res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null
  });
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getSingleEvent: getSingleEvent2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var authenticateToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Token missing."
      });
    }
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
    if (!token || token.includes(" ")) {
      return res.status(401).json({
        success: false,
        message: "Invalid authorization header"
      });
    }
    const secret = env_default.JWT_SECRET;
    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }
    const decoded = jwt2.verify(token, secret);
    if (typeof decoded === "string" || typeof decoded.id !== "number" || !["attendee", "organizer"].includes(decoded.role)) {
      return res.status(401).json({
        success: false,
        message: "Invalid token"
      });
    }
    req.user = {
      id: decoded.id,
      role: decoded.role
    };
    next();
  } catch (error) {
    if (error instanceof jwt2.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }
    return next(error);
  }
};
var authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource"
      });
    }
    next();
  };
};

// src/modules/event/event.route.ts
var router2 = Router2();
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getSingleEvent);
router2.post(
  "/",
  authenticateToken,
  authorizeRoles("organizer"),
  eventController.createEvent
);
router2.patch(
  "/:id",
  authenticateToken,
  authorizeRoles("organizer"),
  eventController.updateEvent
);
router2.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("organizer"),
  eventController.deleteEvent
);
var event_route_default = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var createBooking = async (eventId, attendeeId, ticketsBooked) => {
  const client = await db_default.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT *
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }
    const event = eventResult.rows[0];
    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(
        "Organizers cannot book their own events",
        403
      );
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        "Cannot book tickets for an event that has already passed",
        400
      );
    }
    if (Number(event.available_seats) < ticketsBooked) {
      throw new AppError(
        "Insufficient available seats for this event",
        400
      );
    }
    const totalPrice = Number(event.price) * ticketsBooked;
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [ticketsBooked, eventId]
    );
    const bookingResult = await client.query(
      `INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
      )
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING *`,
      [
        eventId,
        attendeeId,
        ticketsBooked,
        totalPrice
      ]
    );
    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getUserBookings = async (attendeeId) => {
  const result = await db_default.query(
    `SELECT
      bookings.id,
      json_build_object(
        'id', events.id,
        'title', events.title,
        'date', events.date,
        'location', events.location
      ) AS event,
      bookings.tickets_booked,
      bookings.total_price,
      bookings.status,
      bookings.created_at
    FROM bookings
    JOIN events ON bookings.event_id = events.id
    WHERE bookings.attendee_id = $1
    ORDER BY bookings.created_at DESC`,
    [attendeeId]
  );
  return result.rows;
};
var cancelBooking = async (bookingId, attendeeId) => {
  const client = await db_default.connect();
  try {
    await client.query("BEGIN");
    const initialBookingResult = await client.query(
      `SELECT event_id
       FROM bookings
       WHERE id = $1`,
      [bookingId]
    );
    if (initialBookingResult.rows.length === 0) {
      throw new AppError("Booking not found", 404);
    }
    const eventId = initialBookingResult.rows[0].event_id;
    const eventResult = await client.query(
      `SELECT id, date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }
    const bookingResult = await client.query(
      `SELECT *
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId]
    );
    if (bookingResult.rows.length === 0) {
      throw new AppError("Booking not found", 404);
    }
    const booking = bookingResult.rows[0];
    const event = eventResult.rows[0];
    if (Number(booking.attendee_id) !== attendeeId) {
      throw new AppError(
        "You are not allowed to cancel this booking",
        403
      );
    }
    if (booking.status === "cancelled") {
      throw new AppError(
        "This booking has already been cancelled",
        409
      );
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        "Cannot cancel a booking after the event has started",
        400
      );
    }
    const updatedBookingResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [booking.tickets_booked, eventId]
    );
    await client.query("COMMIT");
    return updatedBookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking
};

// src/modules/booking/booking.controller.ts
var getValidBookingId = (id) => {
  if (typeof id !== "string" || id.trim() === "") {
    throw new AppError("Invalid booking ID", 400);
  }
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError("Invalid booking ID", 400);
  }
  return bookingId;
};
var createBooking2 = async (req, res) => {
  const { event_id, tickets_booked } = req.body;
  if (typeof event_id !== "number" || !Number.isInteger(event_id) || event_id <= 0) {
    throw new AppError(
      "event_id must be a positive integer",
      400
    );
  }
  if (typeof tickets_booked !== "number" || !Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    throw new AppError(
      "tickets_booked must be a positive integer",
      400
    );
  }
  const booking = await bookingService.createBooking(
    event_id,
    req.user.id,
    tickets_booked
  );
  return res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking
  });
};
var getUserBookings2 = async (req, res) => {
  const bookings = await bookingService.getUserBookings(
    req.user.id
  );
  return res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings
  });
};
var cancelBooking2 = async (req, res) => {
  const bookingId = getValidBookingId(req.params.id);
  const booking = await bookingService.cancelBooking(
    bookingId,
    req.user.id
  );
  return res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking
  });
};
var bookingController = {
  createBooking: createBooking2,
  getUserBookings: getUserBookings2,
  cancelBooking: cancelBooking2
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.post(
  "/",
  authenticateToken,
  bookingController.createBooking
);
router3.get(
  "/",
  authenticateToken,
  bookingController.getUserBookings
);
router3.patch(
  "/:id/cancel",
  authenticateToken,
  bookingController.cancelBooking
);
var booking_route_default = router3;

// src/app.ts
var app = express();
app.use(express.json());
app.get("/", (req, res) => {
  res.send("EventHive API is running!");
});
app.use("/api/v1/auth", auth_route_default);
app.use("/api/v1/events", event_route_default);
app.use("/api/v1/bookings", booking_route_default);
app.use(errorHandler);
var app_default = app;

// src/server.ts
dotenv2.config();
var PORT = process.env.PORT || 5e3;
var startServer = async () => {
  try {
    app_default.listen(PORT, () => {
      console.log(`EventHive server is running on port ${env_default.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};
startServer();
//# sourceMappingURL=server.js.map