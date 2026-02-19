import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { QuizzesService } from './quizzes.service';
import { CreateQuizDto, SubmitQuizDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('quizzes')
@UseGuards(JwtAuthGuard)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  /** POST /api/quizzes — create quiz (teacher/admin) */
  @UseGuards(RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Post()
  async create(
    @Body() dto: CreateQuizDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.quizzesService.create(dto, userId, userRole);
  }

  /** GET /api/quizzes/lesson/:lessonId — list quizzes for a lesson */
  @Get('lesson/:lessonId')
  async listByLesson(@Param('lessonId') lessonId: string) {
    return this.quizzesService.listByLesson(lessonId);
  }

  /** GET /api/quizzes/:id — get quiz (student view, no answers) */
  @Get(':id')
  async getQuiz(@Param('id') id: string) {
    return this.quizzesService.getById(id, false);
  }

  /** POST /api/quizzes/submit — submit answers and get grade */
  @Post('submit')
  async submit(
    @Body() dto: SubmitQuizDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.quizzesService.submit(dto, userId);
  }

  /** GET /api/quizzes/:id/attempts — user's attempts */
  @Get(':id/attempts')
  async getAttempts(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.quizzesService.getAttempts(id, userId);
  }

  /** DELETE /api/quizzes/:id — delete quiz (teacher/admin) */
  @UseGuards(RolesGuard)
  @Roles(Role.teacher, Role.super_admin)
  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.quizzesService.delete(id, userId, userRole);
  }
}
