import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { CertificatesService } from './certificates.service';
import { IssueCertificateDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('certificates')
@UseGuards(JwtAuthGuard)
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  /** POST /api/certificates — issue certificate for completed course */
  @Post()
  async issue(
    @Body() dto: IssueCertificateDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.certificatesService.issue(userId, dto.courseId);
  }

  /** GET /api/certificates — list user's certificates */
  @Get()
  async list(@CurrentUser('id') userId: string) {
    return this.certificatesService.listByUser(userId);
  }

  /** GET /api/certificates/:id — get specific certificate */
  @Get(':id')
  async getOne(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.certificatesService.getOne(id, userId);
  }

  /** GET /api/certificates/:id/html — get certificate as HTML (for print/PDF) */
  @Get(':id/html')
  async getHtml(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Res() res: Response,
  ) {
    const html = await this.certificatesService.generateHtml(id, userId);
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }
}
