import { model, models, Schema, type Model, type Types } from "mongoose";
import { Event } from "./event.model";

export interface Booking {
  eventId: Types.ObjectId;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const bookingSchema = new Schema<Booking>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (value: string) => EMAIL_REGEX.test(value),
        message: "Email must be a valid email address.",
      },
    },
  },
  {
    timestamps: true,
  },
);

bookingSchema.index({ eventId: 1 });

bookingSchema.pre("save", async function preSaveBooking() {
  this.email = this.email.trim().toLowerCase();

  if (!EMAIL_REGEX.test(this.email)) {
    throw new Error("Email must be a valid email address.");
  }

  // Validate foreign key-like integrity before saving a booking.
  if (this.isNew || this.isModified("eventId")) {
    const eventExists = await Event.exists({ _id: this.eventId });

    if (!eventExists) {
      throw new Error("Referenced event does not exist.");
    }
  }
});

export const Booking: Model<Booking> =
  (models.Booking as Model<Booking>) || model<Booking>("Booking", bookingSchema);
