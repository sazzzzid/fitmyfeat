export const EXERCISE_CATEGORIES = [
  "chest",
  "back",
  "legs",
  "shoulders",
  "arms",
  "core",
  "cardio",
  "full_body",
] as const;

export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];

export const DIET_MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;

export type DietMeal = (typeof DIET_MEALS)[number];

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  instructions: string | null;
  hasMedia: boolean;
  mediaFileName: string | null;
  mediaContentType: string | null;
}

export interface WorkoutTemplateSummary {
  id: string;
  name: string;
  notes: string | null;
  exerciseCount: number;
}

export interface WorkoutTemplateExercise {
  exerciseId: string;
  name: string;
  category: ExerciseCategory;
  sets: number;
  reps: number;
  restSeconds: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  notes: string | null;
  exercises: WorkoutTemplateExercise[];
}

export interface DietTemplateSummary {
  id: string;
  name: string;
  notes: string | null;
  itemCount: number;
}

export interface DietTemplateItem {
  meal: DietMeal;
  name: string;
  portion: string;
}

export interface DietTemplate {
  id: string;
  name: string;
  notes: string | null;
  items: DietTemplateItem[];
}

export interface MemberWorkout {
  weekdays: number[];
  template: WorkoutTemplate | null;
}

export interface MemberDiet {
  template: DietTemplate | null;
}

export interface ProgressEntry {
  id: string;
  recordedOn: string;
  weightGrams: number;
  note: string | null;
}

export interface FeedbackNote {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}
