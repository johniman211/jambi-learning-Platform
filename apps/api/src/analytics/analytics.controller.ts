import {
  Controller,
  Get,
  Param,
  UseGuards,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly prisma: PrismaService,
  ) {}

  /** GET /api/analytics/teacher — get teacher's analytics */
  @UseGuards(RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Get('teacher')
  async getTeacherAnalytics(@CurrentUser('id') userId: string) {
    return this.analyticsService.getTeacherAnalytics(userId);
  }

  /** GET /api/analytics/course/:courseId — get course analytics */
  @UseGuards(RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Get('course/:courseId')
  async getCourseAnalytics(
    @Param('courseId') courseId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    // Check ownership
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }

    return this.analyticsService.getCourseAnalytics(courseId);
  }

  /** GET /api/analytics/platform — get platform-wide analytics (admin) */
  @UseGuards(RolesGuard)
  @Roles(Role.super_admin)
  @Get('platform')
  async getPlatformAnalytics() {
    return this.analyticsService.getPlatformAnalytics();
  }
}
