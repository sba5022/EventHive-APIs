import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authenticateToken } from "../../middleware/auth.middleware";
const router = Router();
router.post("/", authenticateToken, bookingController.createBooking);
router.get("/", authenticateToken, bookingController.getUserBookings);
router.patch("/:id/cancel", authenticateToken, bookingController.cancelBooking);
export default router;
//# sourceMappingURL=booking.route.js.map