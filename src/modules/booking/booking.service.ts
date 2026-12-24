
import pool from "../../config/db";
import { AppError } from "../../middleware/error.middleware";


const createBooking = async (
  eventId: number,
  attendeeId: number,
  ticketsBooked: number
) => {
  const client = await pool.connect();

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


    const totalPrice =
      Number(event.price) * ticketsBooked;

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
        totalPrice,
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

const getUserBookings = async (attendeeId: number) => {
  const result = await pool.query(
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


const cancelBooking = async (
  bookingId: number,
  attendeeId: number
) => {
  const client = await pool.connect();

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

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
