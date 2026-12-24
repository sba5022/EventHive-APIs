
import type { Request, Response } from "express";
import { eventService } from "./event.service";
import { AppError } from "../../middleware/error.middleware";


const isValidDate = (value: unknown): value is string => {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    !Number.isNaN(Date.parse(value))
  );
};


const validateEventData = (
  body: any,
  isUpdate = false
) => {
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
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

  const requiredFields = isUpdate
    ? Object.keys(body)
    : allowedFields;

  for (const field of requiredFields) {
    const value = body[field];

    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      throw new AppError(`${field} is required`, 400);
    }

  
    if (
      ["title", "description", "category", "location"].includes(field) &&
      (typeof value !== "string" || !value.trim())
    ) {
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


    if (
      field === "total_seats" &&
      (!Number.isInteger(value) || value <= 0)
    ) {
      throw new AppError(
        "total_seats must be a positive integer",
        400
      );
    }

  
    if (
      field === "price" &&
      (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0
      )
    ) {
      throw new AppError(
        "price must be a number greater than or equal to 0",
        400
      );
    }
  }
};


const getValidEventId = (
  id: string | string[] | undefined
): number => {
  if (typeof id !== "string" || id.trim() === "") {
    throw new AppError("Invalid event ID", 400);
  }

  const eventId = Number(id);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError("Invalid event ID", 400);
  }

  return eventId;
};


const createEvent = async (
  req: Request,
  res: Response
) => {
  validateEventData(req.body);

  const event = await eventService.createEvent(
    req.body,
    req.user!.id
  );

  return res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};


const getAllEvents = async (
  req: Request,
  res: Response
) => {
  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim()
      : undefined;

  const events = await eventService.getAllEvents(search);

  return res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};


const getSingleEvent = async (
  req: Request,
  res: Response
) => {
  const eventId = getValidEventId(req.params.id);

  const event = await eventService.getSingleEvent(eventId);

  return res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};


const updateEvent = async (
  req: Request,
  res: Response
) => {
  validateEventData(req.body, true);

  const eventId = getValidEventId(req.params.id);

  const event = await eventService.updateEvent(
    eventId,
    req.user!.id,
    req.body
  );

  return res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};


const deleteEvent = async (
  req: Request,
  res: Response
) => {
  const eventId = getValidEventId(req.params.id);

  await eventService.deleteEvent(
    eventId,
    req.user!.id
  );

  return res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
