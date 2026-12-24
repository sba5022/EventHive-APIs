
import { Router } from "express";
import { eventController } from "./event.controller";
import {
  authenticateToken,
  authorizeRoles,
} from "../../middleware/auth.middleware";

const router = Router();

// Public routes
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);

// Organizer-only routes
router.post(
  "/",
  authenticateToken,
  authorizeRoles("organizer"),
  eventController.createEvent
);

router.patch(
  "/:id",
  authenticateToken,
  authorizeRoles("organizer"),
  eventController.updateEvent
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("organizer"),
  eventController.deleteEvent
);

export default router;
