import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateAnnouncementDto {
  @IsUUID()
  courseId!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  body?: string;
}
