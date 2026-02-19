import { IsBoolean, IsInt, IsUUID, Min } from 'class-validator';

export class ToggleCompleteDto {
  @IsUUID()
  lessonId!: string;

  @IsBoolean()
  completed!: boolean;
}

export class UpdatePositionDto {
  @IsUUID()
  lessonId!: string;

  @IsInt()
  @Min(0)
  positionSec!: number;
}
