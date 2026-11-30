import { describe, expect, it } from "vitest";
import {
  exerciseCreate,
  exercisePatch,
  gramsFromKilograms,
  kilogramsFromGrams,
  progressBody,
  WORKOUT_INVALID,
  workoutTemplateBody,
} from "@/components/owner/workout-form";

const exerciseId = "11111111-1111-4111-8111-111111111111";

describe("workout form", () => {
  it("omits empty instructions and clears them on edit", () => {
    expect(exerciseCreate({ name: "Press", category: "chest", instructions: "" })).toEqual({
      name: "Press",
      category: "chest",
    });
    expect(
      exercisePatch(
        { name: "Press", category: "chest", instructions: "Slow" },
        { name: "Press", category: "chest", instructions: "" },
      ),
    ).toEqual({ instructions: null });
  });

  it("keeps routine order and omits a zero rest", () => {
    const body = workoutTemplateBody({
      name: "Push",
      notes: "",
      items: [
        { exerciseId, sets: "3", reps: "8", restSeconds: "" },
        { exerciseId, sets: "2", reps: "12", restSeconds: "60" },
      ],
    });
    expect("items" in body ? body.items : body).toEqual([
      { exerciseId, sets: 3, reps: 8 },
      { exerciseId, sets: 2, reps: 12, restSeconds: 60 },
    ]);
  });

  it("converts kilograms to integer grams", () => {
    expect(gramsFromKilograms("72.5")).toBe(72500);
    expect(kilogramsFromGrams(72500)).toBe("72.5");
    expect(gramsFromKilograms("19.999")).toEqual({ error: WORKOUT_INVALID });
    expect(progressBody({ recordedOn: "2026-11-29", kilograms: "80", note: "" })).toEqual({
      recordedOn: "2026-11-29",
      weightGrams: 80000,
    });
  });
});
