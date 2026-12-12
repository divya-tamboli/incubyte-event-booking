import type { Response } from "express";
import mongoose from "mongoose";
import Event from "../models/Event.js";
import Booking from "../models/Booking.js";
import type { AuthRequest } from "../middleware/authMiddleware.js";
import { validateTicketRequest } from "../utils/bookingValidation.js";

export const bookEvent = async (req: AuthRequest, res: Response) => {
  let reservedEventId: mongoose.Types.ObjectId | null = null;
  const { tickets } = req.body;

  try {
    const validationError = validateTicketRequest(tickets);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const event = await Event.findOneAndUpdate(
      {
        _id: req.params.id,
        date: { $gt: new Date() },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { new: true }
    );

    if (!event) {
      return res.status(400).json({
        message: "Event unavailable, already started, or insufficient seats",
      });
    }

    reservedEventId = event._id;

    const booking = await Booking.create({
      user: req.user!.id,
      event: event._id,
      tickets,
      totalPrice: event.price * tickets,
      status: "confirmed",
    });

    return res.status(201).json({
      message: "Booking successful",
      booking,
    });
  } catch (error) {
    if (reservedEventId) {
      await Event.findByIdAndUpdate(reservedEventId, {
        $inc: { seatsAvailable: tickets },
      });
    }

    return res.status(500).json({ message: "Booking failed" });
  }
};

export const getMyBookings = async (req: AuthRequest, res: Response) => {
  try {
    const bookings = await Booking.find({ user: req.user!.id })
      .populate("event")
      .sort({ bookedAt: -1 });

    return res.status(200).json(bookings);
  } catch {
    return res.status(500).json({ message: "Could not fetch bookings" });
  }
};

export const cancelBooking = async (req: AuthRequest, res: Response) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user!.id,
      status: "confirmed",
    }).populate("event");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found or already cancelled" });
    }

    const event = await Event.findById(booking.event);

    if (!event || event.date <= new Date()) {
      return res.status(400).json({ message: "Cancellation is not allowed after the event starts" });
    }

    const cancelled = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        user: req.user!.id,
        status: "confirmed",
      },
      { status: "cancelled" },
      { new: true }
    );

    if (!cancelled) {
      return res.status(409).json({ message: "Booking was already cancelled" });
    }

    await Event.findByIdAndUpdate(event._id, {
      $inc: { seatsAvailable: booking.tickets },
    });

    return res.status(200).json({
      message: "Booking cancelled successfully",
      booking: cancelled,
    });
  } catch {
    return res.status(500).json({ message: "Cancellation failed" });
  }
};

export const addSeats = async (req: AuthRequest, res: Response) => {
  try {
    const { seats } = req.body;

    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({ message: "Seats must be a positive integer" });
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { $inc: { seatsAvailable: seats } },
      { new: true }
    );

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    return res.status(200).json({ message: "Seats added successfully", event });
  } catch {
    return res.status(500).json({ message: "Could not add seats" });
  }
};