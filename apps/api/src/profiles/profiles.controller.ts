import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ProfilesService } from './profiles.service';
import { UpdateProfileDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  /** GET /api/profiles/me — get current user's profile */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.profilesService.getMyProfile(userId);
  }

  /** PATCH /api/profiles/me — update current user's profile */
  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profilesService.updateProfile(userId, dto);
  }

  /** GET /api/profiles/me/completed — get completed courses */
  @UseGuards(JwtAuthGuard)
  @Get('me/completed')
  async getCompletedCourses(@CurrentUser('id') userId: string) {
    return this.profilesService.getCompletedCourses(userId);
  }

  /** GET /api/profiles/:id — get public profile */
  @Get(':id')
  async getPublicProfile(@Param('id') id: string) {
    return this.profilesService.getPublicProfile(id);
  }
}
