import { Router } from "express";
import {
  getMyBookings,
  cancelBooking,
} from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/me", protect, getMyBookings);
router.post("/:id/cancel", protect, cancelBooking);

export default router;