import { isUtcDay } from "@/components/owner/attendance-form";
import type { DietMeal, DietTemplateItem, Exercise, ExerciseCategory } from "@/types/workout";
import { EXERCISE_CATEGORIES } from "@/types/workout";

export const WORKOUT_INVALID = "Workout values are not valid";
export const MEDIA_INVALID = "Exercise media must be an image or video";

const MEDIA_TYPES = ["image/png", "image/jpeg", "image/webp", "video/mp4", "video/webm"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const CATEGORY_LABEL: Record<ExerciseCategory, string> = {
  chest: "Chest",
  back: "Back",
  legs: "Legs",
  shoulders: "Shoulders",
  arms: "Arms",
  core: "Core",
  cardio: "Cardio",
  full_body: "Full body",
};

export const MEAL_LABEL: Record<DietMeal, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export const WEEKDAY_LABEL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export function exerciseCreate(input: {
  name: string;
  category: string;
  instructions: string;
}): { name: string; category: ExerciseCategory; instructions?: string } | { error: string } {
  if (!isLabel(input.name, 80) || !isCategory(input.category)) {
    return { error: WORKOUT_INVALID };
  }
  const body: { name: string; category: ExerciseCategory; instructions?: string } = {
    name: input.name,
    category: input.category,
  };
  if (input.instructions.length > 0) {
    if (!isLabel(input.instructions, 2000)) {
      return { error: WORKOUT_INVALID };
    }
    body.instructions = input.instructions;
  }
  return body;
}

export function exercisePatch(
  current: Pick<Exercise, "name" | "category" | "instructions">,
  draft: { name: string; category: string; instructions: string },
): { name?: string; category?: ExerciseCategory; instructions?: string | null } | { error: string } {
  const body: { name?: string; category?: ExerciseCategory; instructions?: string | null } = {};
  if (draft.name !== current.name) {
    if (!isLabel(draft.name, 80)) {
      return { error: WORKOUT_INVALID };
    }
    body.name = draft.name;
  }
  if (draft.category !== current.category) {
    if (!isCategory(draft.category)) {
      return { error: WORKOUT_INVALID };
    }
    body.category = draft.category;
  }
  if (draft.instructions !== (current.instructions ?? "")) {
    if (draft.instructions.length === 0) {
      body.instructions = null;
    } else if (!isLabel(draft.instructions, 2000)) {
      return { error: WORKOUT_INVALID };
    } else {
      body.instructions = draft.instructions;
    }
  }
  if (Object.keys(body).length === 0) {
    return { error: WORKOUT_INVALID };
  }
  return body;
}

export function mediaFileError(file: Pick<File, "type" | "size">): string | null {
  if (!MEDIA_TYPES.includes(file.type) || file.size < 1 || file.size > 2_000_000) {
    return MEDIA_INVALID;
  }
  return null;
}

export interface WorkoutItemDraft {
  exerciseId: string;
  sets: string;
  reps: string;
  restSeconds: string;
}

export function workoutTemplateBody(input: {
  name: string;
  notes: string;
  items: WorkoutItemDraft[];
}): { name: string; notes?: string; items: { exerciseId: string; sets: number; reps: number; restSeconds?: number }[] } | { error: string } {
  if (!isLabel(input.name, 80) || input.items.length < 1 || input.items.length > 40) {
    return { error: WORKOUT_INVALID };
  }
  const items = [];
  for (const item of input.items) {
    const sets = integerIn(item.sets, 1, 20);
    const reps = integerIn(item.reps, 1, 100);
    const rest = item.restSeconds.trim().length === 0 ? 0 : integerIn(item.restSeconds, 0, 600);
    if (!UUID.test(item.exerciseId) || sets === null || reps === null || rest === null) {
      return { error: WORKOUT_INVALID };
    }
    items.push(rest === 0 ? { exerciseId: item.exerciseId, sets, reps } : { exerciseId: item.exerciseId, sets, reps, restSeconds: rest });
  }
  const body: { name: string; notes?: string; items: typeof items } = { name: input.name, items };
  if (input.notes.length > 0) {
    if (!isLabel(input.notes, 500)) {
      return { error: WORKOUT_INVALID };
    }
    body.notes = input.notes;
  }
  return body;
}

export interface DietItemDraft {
  meal: string;
  name: string;
  portion: string;
}

export function dietTemplateBody(input: {
  name: string;
  notes: string;
  items: DietItemDraft[];
}): { name: string; notes?: string; items: DietTemplateItem[] } | { error: string } {
  if (!isLabel(input.name, 80) || input.items.length < 1 || input.items.length > 40) {
    return { error: WORKOUT_INVALID };
  }
  const items: DietTemplateItem[] = [];
  for (const item of input.items) {
    if (!isMeal(item.meal) || !isLabel(item.name, 80) || !isLabel(item.portion, 40)) {
      return { error: WORKOUT_INVALID };
    }
    items.push({ meal: item.meal, name: item.name, portion: item.portion });
  }
  const body: { name: string; notes?: string; items: DietTemplateItem[] } = { name: input.name, items };
  if (input.notes.length > 0) {
    if (!isLabel(input.notes, 500)) {
      return { error: WORKOUT_INVALID };
    }
    body.notes = input.notes;
  }
  return body;
}

export function assignmentWeekdays(days: readonly number[]): number[] | { error: string } {
  const unique = [...new Set(days)].sort((left, right) => left - right);
  if (unique.length < 1 || unique.length > 7 || unique.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
    return { error: WORKOUT_INVALID };
  }
  return unique;
}

export function gramsFromKilograms(value: string): number | { error: string } {
  if (!/^\d+(\.\d{1,3})?$/.test(value)) {
    return { error: WORKOUT_INVALID };
  }
  const [whole, fraction = ""] = value.split(".");
  const grams = Number(whole) * 1000 + Number(fraction.padEnd(3, "0"));
  if (grams < 20_000 || grams > 300_000) {
    return { error: WORKOUT_INVALID };
  }
  return grams;
}

export function kilogramsFromGrams(grams: number): string {
  const whole = Math.trunc(grams / 1000);
  const fraction = String(grams % 1000).padStart(3, "0").replace(/0+$/, "");
  return fraction.length > 0 ? `${whole}.${fraction}` : String(whole);
}

export function progressBody(input: {
  recordedOn: string;
  kilograms: string;
  note: string;
}): { recordedOn: string; weightGrams: number; note?: string } | { error: string } {
  const weightGrams = gramsFromKilograms(input.kilograms);
  if (!isUtcDay(input.recordedOn) || typeof weightGrams !== "number") {
    return { error: WORKOUT_INVALID };
  }
  const body: { recordedOn: string; weightGrams: number; note?: string } = { recordedOn: input.recordedOn, weightGrams };
  if (input.note.length > 0) {
    if (!isLabel(input.note, 200)) {
      return { error: WORKOUT_INVALID };
    }
    body.note = input.note;
  }
  return body;
}

export function feedbackBody(body: string): string | { error: string } {
  if (!isLabel(body, 1000)) {
    return { error: WORKOUT_INVALID };
  }
  return body;
}

function isCategory(value: string): value is ExerciseCategory {
  return (EXERCISE_CATEGORIES as readonly string[]).includes(value);
}

function isMeal(value: string): value is DietTemplateItem["meal"] {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function isLabel(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && /\S/.test(value);
}

function integerIn(value: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return parsed >= min && parsed <= max ? parsed : null;
}
