import { IsString, IsUUID, MinLength } from 'class-validator';

export class CreateCommentDto {
  @IsUUID()
  lessonId!: string;

  @IsString()
  @MinLength(1)
  content!: string;
}
