import { IsArray, IsInt, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateQuestionDto {
  @IsString()
  text!: string;

  @IsString()
  optionA!: string;

  @IsString()
  optionB!: string;

  @IsOptional()
  @IsString()
  optionC?: string;

  @IsOptional()
  @IsString()
  optionD?: string;

  @IsString()
  correctOpt!: string; // "A","B","C","D"
}

export class CreateQuizDto {
  @IsUUID()
  lessonId!: string;

  @IsString()
  title!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuestionDto)
  questions!: CreateQuestionDto[];
}

export class SubmitQuizDto {
  @IsUUID()
  quizId!: string;

  // Record<questionId, selectedOpt>
  answers!: Record<string, string>;
}
