import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProgressService } from './progress.service';
import { ToggleCompleteDto, UpdatePositionDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('progress')
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  /** POST /api/progress/complete — toggle lesson completion */
  @Post('complete')
  async toggleComplete(
    @CurrentUser('id') userId: string,
    @Body() dto: ToggleCompleteDto,
  ) {
    return this.progressService.toggleComplete(userId, dto);
  }

  /** POST /api/progress/position — update playback position */
  @Post('position')
  async updatePosition(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePositionDto,
  ) {
    return this.progressService.updatePosition(userId, dto);
  }

  /** GET /api/progress/course/:courseId — progress for a course */
  @Get('course/:courseId')
  async getCourseProgress(
    @CurrentUser('id') userId: string,
    @Param('courseId') courseId: string,
  ) {
    return this.progressService.getCourseProgress(userId, courseId);
  }

  /** GET /api/progress/stats — overall user stats */
  @Get('stats')
  async getUserStats(@CurrentUser('id') userId: string) {
    return this.progressService.getUserStats(userId);
  }

  /** GET /api/progress/courses?ids=id1,id2 — batch progress for course cards */
  @Get('courses')
  async getCoursesProgress(
    @CurrentUser('id') userId: string,
    @Query('ids') ids: string,
  ) {
    const courseIds = ids ? ids.split(',').filter(Boolean) : [];
    return this.progressService.getProgressForCourses(userId, courseIds);
  }
}
