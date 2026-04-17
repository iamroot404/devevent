import { model, models, Schema, type Model } from "mongoose";

export interface Event {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

type RequiredStringField =
  | "title"
  | "description"
  | "overview"
  | "image"
  | "venue"
  | "location"
  | "date"
  | "time"
  | "mode"
  | "audience"
  | "organizer";

const REQUIRED_STRING_FIELDS: RequiredStringField[] = [
  "title",
  "description",
  "overview",
  "image",
  "venue",
  "location",
  "date",
  "time",
  "mode",
  "audience",
  "organizer",
];

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const normalizeDateToIso = (value: string): string => {
  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error("Date must be a valid date string.");
  }

  return parsedDate.toISOString();
};

const normalizeTime = (value: string): string => {
  const trimmedValue = value.trim();
  const timeMatch = trimmedValue.match(/^(\d{1,2}):(\d{2})(?:\s*([AaPp][Mm]))?$/);

  if (!timeMatch) {
    throw new Error("Time must be in HH:mm or h:mm AM/PM format.");
  }

  const [, hoursText, minutesText, meridiemText] = timeMatch;
  let hours = Number(hoursText);
  const minutes = Number(minutesText);

  if (minutes < 0 || minutes > 59) {
    throw new Error("Time minutes must be between 00 and 59.");
  }

  if (meridiemText) {
    if (hours < 1 || hours > 12) {
      throw new Error("12-hour time must use hours between 1 and 12.");
    }

    const meridiem = meridiemText.toLowerCase();

    if (meridiem === "pm" && hours !== 12) {
      hours += 12;
    } else if (meridiem === "am" && hours === 12) {
      hours = 0;
    }
  } else if (hours < 0 || hours > 23) {
    throw new Error("24-hour time must use hours between 00 and 23.");
  }

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

const normalizeStringArray = (values: string[], fieldName: string): string[] => {
  const normalizedValues = values.map((value) => value.trim()).filter((value) => value.length > 0);

  if (normalizedValues.length === 0) {
    throw new Error(`${fieldName} must contain at least one non-empty value.`);
  }

  return normalizedValues;
};

const eventSchema = new Schema<Event>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, trim: true },
    description: { type: String, required: true, trim: true },
    overview: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    mode: { type: String, required: true, trim: true },
    audience: { type: String, required: true, trim: true },
    agenda: { type: [String], required: true },
    organizer: { type: String, required: true, trim: true },
    tags: { type: [String], required: true },
  },
  {
    timestamps: true,
  },
);

eventSchema.index({ slug: 1 }, { unique: true });

eventSchema.pre("save", function preSaveEvent() {
  // Enforce non-empty required strings and normalize whitespace.
  for (const field of REQUIRED_STRING_FIELDS) {
    const fieldValue = this[field];

    if (typeof fieldValue !== "string" || fieldValue.trim().length === 0) {
      throw new Error(`${field} is required and cannot be empty.`);
    }

    this[field] = fieldValue.trim();
  }

  this.agenda = normalizeStringArray(this.agenda, "agenda");
  this.tags = normalizeStringArray(this.tags, "tags");

  // Regenerate slug only when title changes.
  if (this.isModified("title")) {
    this.slug = slugify(this.title);

    if (this.slug.length === 0) {
      throw new Error("Slug cannot be empty after title normalization.");
    }
  }

  // Keep date and time in consistent machine-friendly formats.
  if (this.isModified("date")) {
    this.date = normalizeDateToIso(this.date);
  }

  if (this.isModified("time")) {
    this.time = normalizeTime(this.time);
  }
});

export const Event: Model<Event> = (models.Event as Model<Event>) || model<Event>("Event", eventSchema);
