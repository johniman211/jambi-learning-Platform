import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class CertificatesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Check if user completed all lessons in a course */
  private async isCourseCompleted(userId: string, courseId: string): Promise<boolean> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { lessons: { select: { id: true } } },
    });
    if (!course) return false;
    if (course.lessons.length === 0) return false;

    const completedCount = await this.prisma.progress.count({
      where: {
        userId,
        lessonId: { in: course.lessons.map((l) => l.id) },
        completed: true,
      },
    });

    return completedCount === course.lessons.length;
  }

  /** Issue a certificate for a completed course */
  async issue(userId: string, courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { creator: { select: { name: true } } },
    });
    if (!course) throw new NotFoundException('Course not found');

    const isCompleted = await this.isCourseCompleted(userId, courseId);
    if (!isCompleted) {
      throw new BadRequestException('Course not completed yet');
    }

    // Check if certificate already exists
    const existing = await this.prisma.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) return existing;

    // Create certificate record
    const cert = await this.prisma.certificate.create({
      data: { userId, courseId },
      include: {
        course: { select: { title: true } },
        user: { select: { name: true } },
      },
    });

    return cert;
  }

  /** Get all certificates for a user */
  async listByUser(userId: string) {
    return this.prisma.certificate.findMany({
      where: { userId },
      include: {
        course: { select: { id: true, title: true } },
      },
      orderBy: { issuedAt: 'desc' },
    });
  }

  /** Get a specific certificate */
  async getOne(certId: string, userId: string) {
    const cert = await this.prisma.certificate.findUnique({
      where: { id: certId },
      include: {
        course: { select: { id: true, title: true, creator: { select: { name: true } } } },
        user: { select: { name: true } },
      },
    });
    if (!cert) throw new NotFoundException('Certificate not found');
    if (cert.userId !== userId) throw new NotFoundException('Certificate not found');
    return cert;
  }

  /** Generate certificate HTML (simple template) */
  async generateHtml(certId: string, userId: string): Promise<string> {
    const cert = await this.getOne(certId, userId);
    
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Certificate of Completion</title>
  <style>
    body { font-family: 'Georgia', serif; text-align: center; padding: 60px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; margin: 0; }
    .certificate { background: white; padding: 60px; border-radius: 20px; max-width: 800px; margin: 0 auto; box-shadow: 0 20px 60px rgba(0,0,0,0.3); }
    .border { border: 3px solid #667eea; padding: 40px; border-radius: 10px; }
    h1 { color: #667eea; font-size: 2.5em; margin-bottom: 10px; }
    .subtitle { color: #764ba2; font-size: 1.2em; margin-bottom: 30px; }
    .recipient { font-size: 2em; color: #333; margin: 20px 0; font-weight: bold; }
    .course { font-size: 1.5em; color: #667eea; margin: 20px 0; font-style: italic; }
    .date { color: #666; margin-top: 30px; }
    .seal { width: 80px; height: 80px; margin: 20px auto; background: #667eea; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="border">
      <h1>Certificate of Completion</h1>
      <p class="subtitle">This is to certify that</p>
      <p class="recipient">${cert.user.name}</p>
      <p class="subtitle">has successfully completed the course</p>
      <p class="course">"${cert.course.title}"</p>
      <p class="subtitle">Instructed by ${cert.course.creator?.name || 'Jambi Learning Platform'}</p>
      <div class="seal">JLP</div>
      <p class="date">Issued on ${new Date(cert.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
    </div>
  </div>
</body>
</html>`;
    return html;
  }
}
