import { Router } from "express";
import {
  createEvent,
  getEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
} from "../controllers/eventController.js";
import { bookEvent, addSeats } from "../controllers/bookingController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", protect, getEvents);
router.get("/search", protect, searchEvents);
router.post("/", protect, adminOnly, createEvent);
router.put("/:id", protect, adminOnly, updateEvent);
router.delete("/:id", protect, adminOnly, deleteEvent);
router.post("/:id/book", protect, bookEvent);
router.post("/:id/add-seats", protect, adminOnly, addSeats);

export default router;