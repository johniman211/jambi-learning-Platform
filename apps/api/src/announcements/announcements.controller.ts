import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  /** POST /api/announcements — create (teacher/admin) */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Post()
  async create(
    @Body() dto: CreateAnnouncementDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.announcementsService.create(dto, userId, userRole);
  }

  /** GET /api/announcements/course/:courseId — list for a course (public) */
  @Get('course/:courseId')
  async listByCourse(@Param('courseId') courseId: string) {
    return this.announcementsService.listByCourse(courseId);
  }

  /** DELETE /api/announcements/:id — delete (teacher/admin) */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.announcementsService.delete(id, userId, userRole);
  }
}
