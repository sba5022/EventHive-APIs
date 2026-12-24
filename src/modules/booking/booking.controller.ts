
import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import { AppError } from "../../middleware/error.middleware";


const getValidBookingId = (
  id: string | string[] | undefined
): number => {
  if (typeof id !== "string" || id.trim() === "") {
    throw new AppError("Invalid booking ID", 400);
  }

  const bookingId = Number(id);

  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError("Invalid booking ID", 400);
  }

  return bookingId;
};


const createBooking = async (
  req: Request,
  res: Response
) => {
  const { event_id, tickets_booked } = req.body;

  if (
    typeof event_id !== "number" ||
    !Number.isInteger(event_id) ||
    event_id <= 0
  ) {
    throw new AppError(
      "event_id must be a positive integer",
      400
    );
  }

  if (
    typeof tickets_booked !== "number" ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0
  ) {
    throw new AppError(
      "tickets_booked must be a positive integer",
      400
    );
  }

  const booking = await bookingService.createBooking(
    event_id,
    req.user!.id,
    tickets_booked
  );

  return res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};


const getUserBookings = async (
  req: Request,
  res: Response
) => {
  const bookings = await bookingService.getUserBookings(
    req.user!.id
  );

  return res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};


const cancelBooking = async (
  req: Request,
  res: Response
) => {
  const bookingId = getValidBookingId(req.params.id);

  const booking = await bookingService.cancelBooking(
    bookingId,
    req.user!.id
  );

  return res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
