import type { Response } from "express";
import Event from "../models/Event.js";
import type { AuthRequest } from "../middleware/authMiddleware.js";

export const createEvent = async (req: AuthRequest, res: Response) => {
  try {
    const { eventCode, name, venue, category, date, price, seatsAvailable } = req.body;

    if (!eventCode || !name || !venue || !category || !date || price == null || seatsAvailable == null) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (Number.isNaN(new Date(date).getTime()) || new Date(date) <= new Date()) {
      return res.status(400).json({ message: "Event date must be in the future" });
    }
    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({ message: "Price must be zero or greater" });
    }
    if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
      return res.status(400).json({ message: "Seats available must be a non-negative whole number" });
    }
    if (!["concert", "conference", "sports", "theatre"].includes(category)) {
      return res.status(400).json({ message: "Invalid event category" });
    }

    const existing = await Event.findOne({ eventCode: String(eventCode).trim() });
    if (existing) {
      return res.status(409).json({ message: "Event code already exists" });
    }

    const event = await Event.create({
      eventCode: String(eventCode).trim(), name: String(name).trim(), venue: String(venue).trim(),
      category, date, price, seatsAvailable,
      createdBy: req.user!.id,
    });

    return res.status(201).json({ message: "Event created", event });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return res.status(409).json({ message: "Event code already exists" });
    }
    return res.status(500).json({ message: "Could not create event" });
  }
};

export const getEvents = async (_req: AuthRequest, res: Response) => {
  try {
    const events = await Event.find({ date: { $gt: new Date() } }).sort({ date: 1 });
    return res.status(200).json(events);
  } catch {
    return res.status(500).json({ message: "Could not fetch events" });
  }
};

export const searchEvents = async (req: AuthRequest, res: Response) => {
  try {
    const { name, venue, category, startDate, endDate, dateFrom, dateTo, minPrice, maxPrice } = req.query;

    const filter: Record<string, unknown> = {
      date: { $gt: new Date() },
    };

    if (name) filter.name = { $regex: String(name), $options: "i" };
    if (venue) filter.venue = { $regex: String(venue), $options: "i" };
    if (category) filter.category = category;

    const from = startDate ?? dateFrom;
    const to = endDate ?? dateTo;
    if ((from && Number.isNaN(new Date(String(from)).getTime())) ||
        (to && Number.isNaN(new Date(String(to)).getTime()))) {
      return res.status(400).json({ message: "Invalid date range" });
    }
    if (from && to && new Date(String(from)) > new Date(String(to))) {
      return res.status(400).json({ message: "Start date must be before end date" });
    }
    if (from || to) {
      const endDate = to ? String(to) : undefined;
      const inclusiveEndDate = endDate
        ? /^\d{4}-\d{2}-\d{2}$/.test(endDate)
          ? new Date(`${endDate}T23:59:59.999Z`)
          : new Date(endDate)
        : undefined;
      filter.date = {
        $gt: new Date(),
        ...(from ? { $gte: new Date(String(from)) } : {}),
        ...(inclusiveEndDate ? { $lte: inclusiveEndDate } : {}),
      };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const minimum = minPrice === undefined ? undefined : Number(minPrice);
      const maximum = maxPrice === undefined ? undefined : Number(maxPrice);
      if ((minimum !== undefined && (!Number.isFinite(minimum) || minimum < 0)) ||
          (maximum !== undefined && (!Number.isFinite(maximum) || maximum < 0))) {
        return res.status(400).json({ message: "Price range must contain non-negative numbers" });
      }
      if (minimum !== undefined && maximum !== undefined && minimum > maximum) {
        return res.status(400).json({ message: "Minimum price must not exceed maximum price" });
      }
      filter.price = {
        ...(minimum !== undefined ? { $gte: minimum } : {}),
        ...(maximum !== undefined ? { $lte: maximum } : {}),
      };
    }

    const events = await Event.find(filter).sort({ date: 1 });
    return res.status(200).json(events);
  } catch {
    return res.status(500).json({ message: "Search failed" });
  }
};

export const updateEvent = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ message: "At least one event field is required" });
    }
    if (req.body.price !== undefined && (!Number.isFinite(req.body.price) || req.body.price < 0)) {
      return res.status(400).json({ message: "Price must be zero or greater" });
    }
    if (req.body.seatsAvailable !== undefined &&
        (!Number.isInteger(req.body.seatsAvailable) || req.body.seatsAvailable < 0)) {
      return res.status(400).json({ message: "Seats available must be a non-negative whole number" });
    }
    if (req.body.category && !["concert", "conference", "sports", "theatre"].includes(req.body.category)) {
      return res.status(400).json({ message: "Invalid event category" });
    }
    if (req.body.eventCode) {
      const existing = await Event.findOne({
        eventCode: String(req.body.eventCode).trim(),
        _id: { $ne: req.params.id },
      });
      if (existing) {
        return res.status(409).json({ message: "Event code already exists" });
      }
      req.body.eventCode = String(req.body.eventCode).trim();
    }
    if (req.body.date && (Number.isNaN(new Date(req.body.date).getTime()) || new Date(req.body.date) <= new Date())) {
      return res.status(400).json({ message: "Event date must be in the future" });
    }
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!event) return res.status(404).json({ message: "Event not found" });
    return res.status(200).json({ message: "Event updated", event });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return res.status(409).json({ message: "Event code already exists" });
    }
    return res.status(400).json({ message: "Could not update event" });
  }
};

export const deleteEvent = async (req: AuthRequest, res: Response) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    return res.status(200).json({ message: "Event deleted" });
  } catch {
    return res.status(500).json({ message: "Could not delete event" });
  }
};