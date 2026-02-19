// Shared types for Jambi Learning Platform

export type UserRole = 'student' | 'teacher' | 'super_admin';

export type CourseVisibility = 'public' | 'private';

export type MediaType = 'video360' | 'audio' | 'pdf';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
