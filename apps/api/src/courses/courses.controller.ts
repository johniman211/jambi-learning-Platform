import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import * as fs from 'fs';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  /** GET /api/courses?published=true — public list */
  /** GET /api/courses?mine=true — teacher's own courses (auth required) */
  /** GET /api/courses?all=true — admin list all (auth required) */
  @Get()
  async list(
    @Query('published') published?: string,
    @Query('mine') mine?: string,
    @Query('all') all?: string,
  ) {
    // Default: list published courses (public)
    if (published === 'true' || (!mine && !all)) {
      return this.coursesService.listPublished();
    }
    // mine and all require auth — handled at endpoint level below
    return this.coursesService.listPublished();
  }

  /** GET /api/courses/mine — teacher's own courses */
  @UseGuards(JwtAuthGuard)
  @Get('mine')
  async listMine(@CurrentUser('id') userId: string) {
    return this.coursesService.listByCreator(userId);
  }

  /** GET /api/courses/all — admin list all */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.super_admin)
  @Get('all')
  async listAll() {
    return this.coursesService.listAll();
  }

  /** GET /api/courses/search?q=&category= — search courses */
  @Get('search')
  async search(
    @Query('q') q?: string,
    @Query('category') category?: string,
  ) {
    return this.coursesService.search(q || '', category);
  }

  /** GET /api/courses/categories — distinct categories */
  @Get('categories')
  async getCategories() {
    return this.coursesService.getCategories();
  }

  /** GET /api/courses/:id — single course with lessons */
  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.coursesService.getById(id);
  }

  /** POST /api/courses — create course (teacher or admin) */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Post()
  async create(
    @Body() dto: CreateCourseDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.coursesService.create(dto, userId);
  }

  /** PATCH /api/courses/:id/publish — toggle publish */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Patch(':id/publish')
  async togglePublish(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.coursesService.togglePublish(id, userId, userRole);
  }

  /** POST /api/courses/:id/upload-video — upload video for course */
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
    return this.coursesService.uploadVideo(id, file, userId, userRole);
  }

  /** POST /api/courses/:id/upload-pdf — upload PDF for course */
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
    return this.coursesService.uploadPdf(id, file, userId, userRole);
  }

  /** GET /api/courses/:id/media?type=video360|audio|pdf — stream course media */
  @UseGuards(JwtAuthGuard)
  @Get(':id/media')
  async streamMedia(
    @Param('id') id: string,
    @Query('type') type: 'video360' | 'audio' | 'pdf',
    @Res() res: Response,
  ) {
    const { filePath, contentType } = await this.coursesService.getMediaPath(id, type);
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

  /** GET /api/courses/:id/download?type=video360|audio|pdf — download course media */
  @UseGuards(JwtAuthGuard)
  @Get(':id/download')
  async downloadMedia(
    @Param('id') id: string,
    @Query('type') type: 'video360' | 'audio' | 'pdf',
    @Res() res: Response,
  ) {
    const { filePath, contentType } = await this.coursesService.getMediaPath(id, type);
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
