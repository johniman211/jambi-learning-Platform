import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import * as fs from 'fs';
import { LessonsService } from './lessons.service';
import { CreateLessonDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  /** GET /api/lessons/:id — single lesson detail */
  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.lessonsService.getById(id);
  }

  /** POST /api/lessons — create lesson metadata (teacher or admin) */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Post()
  async create(
    @Body() dto: CreateLessonDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.lessonsService.create(dto, userId, userRole);
  }

  /** POST /api/lessons/:id/upload-video — upload video (multipart) */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Post(':id/upload-video')
  @UseInterceptors(FileInterceptor('video', { limits: { fileSize: 500 * 1024 * 1024 } }))
  async uploadVideo(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.lessonsService.uploadVideo(id, file, userId, userRole);
  }

  /** POST /api/lessons/:id/upload-pdf — upload PDF (multipart) */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Post(':id/upload-pdf')
  @UseInterceptors(FileInterceptor('pdf', { limits: { fileSize: 50 * 1024 * 1024 } }))
  async uploadPdf(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.lessonsService.uploadPdf(id, file, userId, userRole);
  }

  /** GET /api/lessons/:id/media?type=video360|audio|pdf — authenticated streaming */
  @UseGuards(JwtAuthGuard)
  @Get(':id/media')
  async streamMedia(
    @Param('id') id: string,
    @Query('type') type: 'video360' | 'audio' | 'pdf',
    @Res() res: Response,
  ) {
    const { filePath, contentType } = await this.lessonsService.getMediaPath(id, type);
    const stat = fs.statSync(filePath);

    res.set({
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=86400',
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  }

  /** GET /api/lessons/:id/download?type=video360|audio|pdf — download file for offline */
  @UseGuards(JwtAuthGuard)
  @Get(':id/download')
  async downloadMedia(
    @Param('id') id: string,
    @Query('type') type: 'video360' | 'audio' | 'pdf',
    @Res() res: Response,
  ) {
    const { filePath, contentType } = await this.lessonsService.getMediaPath(id, type);
    const stat = fs.statSync(filePath);
    const ext = type === 'video360' ? '.mp4' : type === 'audio' ? '.m4a' : '.pdf';

    res.set({
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Content-Disposition': `attachment; filename="${id}${ext}"`,
      'Cache-Control': 'private, max-age=86400',
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  }
}
