import mongoose, { Schema } from "mongoose";

export interface IEvent {
  eventCode: string;
  name: string;
  venue: string;
  category: "concert" | "conference" | "sports" | "theatre";
  date: Date;
  price: number;
  seatsAvailable: number;
  createdBy: mongoose.Types.ObjectId;
}

const eventSchema = new Schema<IEvent>(
  {
    eventCode: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["concert", "conference", "sports", "theatre"],
      required: true,
    },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Seats available must be a whole number",
      },
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model<IEvent>("Event", eventSchema);