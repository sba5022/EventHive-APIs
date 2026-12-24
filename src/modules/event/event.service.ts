
import pool from "../../config/db";
import { AppError } from "../../middleware/error.middleware";

interface CreateEventData {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

const createEvent = async (
  eventData: CreateEventData,
  organizerId: number
) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = eventData;

  const result = await pool.query(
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
      organizerId,
    ]
  );

  return result.rows[0];
};

// Get all events
const getAllEvents = async (search?: string) => {
  let query = `
    SELECT *
    FROM events
  `;

  const values: string[] = [];

  if (search) {
    query += `
      WHERE title ILIKE $1
      OR description ILIKE $1
    `;
    values.push(`%${search}%`);
  }

  query += ` ORDER BY created_at DESC`;

  const result = await pool.query(query, values);

  return result.rows;
};

// Get single event with organizer information
const getSingleEvent = async (eventId: number) => {
  const result = await pool.query(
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

// Update event
const updateEvent = async (
  eventId: number,
  organizerId: number,
  eventData: Partial<CreateEventData>
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row while updating its capacity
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
      "price",
    ] as const;

    const setClauses: string[] = [];
   const values: (string | number | Date)[] = [];

    for (const field of allowedFields) {
      const value = eventData[field];

      if (value !== undefined) {
        values.push(value);
        setClauses.push(`${field} = $${values.length}`);
      }
    }

    if (setClauses.length === 0) {
      throw new AppError("At least one field is required to update", 400);
    }

    // Recalculate available seats only if total_seats changes
    if (eventData.total_seats !== undefined) {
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

    values.push(new Date());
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

// Delete event
const deleteEvent = async (
  eventId: number,
  organizerId: number
) => {
  const client = await pool.connect();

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

export const eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
