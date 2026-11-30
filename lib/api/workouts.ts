import { apiClient } from "@/lib/api/client";
import type {
  DietTemplate,
  DietTemplateItem,
  DietTemplateSummary,
  Exercise,
  ExerciseCategory,
  FeedbackNote,
  MemberDiet,
  MemberWorkout,
  ProgressEntry,
  WorkoutTemplate,
  WorkoutTemplateSummary,
} from "@/types/workout";

export interface ExerciseBody {
  name?: string;
  category?: ExerciseCategory;
  instructions?: string | null;
}

export interface WorkoutTemplateBody {
  name: string;
  notes?: string;
  items: { exerciseId: string; sets: number; reps: number; restSeconds?: number }[];
}

export interface DietTemplateBody {
  name: string;
  notes?: string;
  items: DietTemplateItem[];
}

export async function getExercises(category?: ExerciseCategory): Promise<{ exercises: Exercise[] }> {
  const response = await apiClient.get<{ exercises: Exercise[] }>("/exercises", {
    params: category ? { category } : undefined,
  });
  return response.data;
}

export async function createExercise(body: ExerciseBody): Promise<Exercise> {
  const response = await apiClient.post<Exercise>("/exercises", body);
  return response.data;
}

export async function updateExercise(id: string, body: ExerciseBody): Promise<Exercise> {
  const response = await apiClient.patch<Exercise>(`/exercises/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function uploadExerciseMedia(id: string, file: File): Promise<Exercise> {
  const body = new FormData();
  body.append("media", file);
  const response = await apiClient.post<Exercise>(`/exercises/${encodeURIComponent(id)}/media`, body);
  return response.data;
}

export async function downloadExerciseMedia(id: string, fileName: string): Promise<void> {
  const response = await apiClient.get<Blob>(`/exercises/${encodeURIComponent(id)}/media`, { responseType: "blob" });
  const url = URL.createObjectURL(response.data);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function getWorkoutTemplates(): Promise<{ templates: WorkoutTemplateSummary[] }> {
  const response = await apiClient.get<{ templates: WorkoutTemplateSummary[] }>("/workout-templates");
  return response.data;
}

export async function getWorkoutTemplate(id: string): Promise<WorkoutTemplate> {
  const response = await apiClient.get<WorkoutTemplate>(`/workout-templates/${encodeURIComponent(id)}`);
  return response.data;
}

export async function createWorkoutTemplate(body: WorkoutTemplateBody): Promise<WorkoutTemplate> {
  const response = await apiClient.post<WorkoutTemplate>("/workout-templates", body);
  return response.data;
}

export async function replaceWorkoutTemplate(id: string, body: WorkoutTemplateBody): Promise<WorkoutTemplate> {
  const response = await apiClient.put<WorkoutTemplate>(`/workout-templates/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function getDietTemplates(): Promise<{ templates: DietTemplateSummary[] }> {
  const response = await apiClient.get<{ templates: DietTemplateSummary[] }>("/diet-templates");
  return response.data;
}

export async function getDietTemplate(id: string): Promise<DietTemplate> {
  const response = await apiClient.get<DietTemplate>(`/diet-templates/${encodeURIComponent(id)}`);
  return response.data;
}

export async function createDietTemplate(body: DietTemplateBody): Promise<DietTemplate> {
  const response = await apiClient.post<DietTemplate>("/diet-templates", body);
  return response.data;
}

export async function replaceDietTemplate(id: string, body: DietTemplateBody): Promise<DietTemplate> {
  const response = await apiClient.put<DietTemplate>(`/diet-templates/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function getMemberWorkout(memberId: string): Promise<MemberWorkout> {
  const response = await apiClient.get<MemberWorkout>(`/members/${encodeURIComponent(memberId)}/workout`);
  return response.data;
}

export async function assignMemberWorkout(
  memberId: string,
  body: { templateId: string; weekdays: number[] },
): Promise<MemberWorkout> {
  const response = await apiClient.put<MemberWorkout>(`/members/${encodeURIComponent(memberId)}/workout`, body);
  return response.data;
}

export async function clearMemberWorkout(memberId: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/members/${encodeURIComponent(memberId)}/workout`);
  return response.data;
}

export async function getMemberDiet(memberId: string): Promise<MemberDiet> {
  const response = await apiClient.get<MemberDiet>(`/members/${encodeURIComponent(memberId)}/diet`);
  return response.data;
}

export async function assignMemberDiet(memberId: string, templateId: string): Promise<MemberDiet> {
  const response = await apiClient.put<MemberDiet>(`/members/${encodeURIComponent(memberId)}/diet`, { templateId });
  return response.data;
}

export async function clearMemberDiet(memberId: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/members/${encodeURIComponent(memberId)}/diet`);
  return response.data;
}

export async function getProgress(memberId: string): Promise<{ progress: ProgressEntry[] }> {
  const response = await apiClient.get<{ progress: ProgressEntry[] }>(`/members/${encodeURIComponent(memberId)}/progress`);
  return response.data;
}

export async function recordProgress(
  memberId: string,
  body: { recordedOn: string; weightGrams: number; note?: string },
): Promise<ProgressEntry> {
  const response = await apiClient.post<ProgressEntry>(`/members/${encodeURIComponent(memberId)}/progress`, body);
  return response.data;
}

export async function getFeedback(memberId: string): Promise<{ feedback: FeedbackNote[] }> {
  const response = await apiClient.get<{ feedback: FeedbackNote[] }>(`/members/${encodeURIComponent(memberId)}/feedback`);
  return response.data;
}

export async function addFeedback(memberId: string, body: string): Promise<FeedbackNote> {
  const response = await apiClient.post<FeedbackNote>(`/members/${encodeURIComponent(memberId)}/feedback`, { body });
  return response.data;
}
