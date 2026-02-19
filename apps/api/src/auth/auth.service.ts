import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto, LoginDto } from './dto';
import { Role } from '@prisma/client';

export interface JwtPayload {
  sub: string; // user id
  role: Role;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
  user: {
    id: string;
    name: string;
    emailOrPhone: string;
    role: Role;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /** Register a new student account */
  async register(dto: RegisterDto): Promise<AuthResponse> {
    // Check if user already exists
    const existing = await this.prisma.user.findUnique({
      where: { emailOrPhone: dto.emailOrPhone },
    });
    if (existing) {
      throw new ConflictException('An account with this email/phone already exists');
    }

    // Hash password with argon2
    const passwordHash = await argon2.hash(dto.password);

    // Create user (default role: student)
    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        emailOrPhone: dto.emailOrPhone,
        passwordHash,
        role: Role.student,
      },
    });

    // Generate tokens
    const tokens = await this.generateTokens({ sub: user.id, role: user.role });

    return {
      ...tokens,
      user: {
        id: user.id,
        name: user.name,
        emailOrPhone: user.emailOrPhone,
        role: user.role,
      },
    };
  }

  /** Login with email/phone + password */
  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { emailOrPhone: dto.emailOrPhone },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens({ sub: user.id, role: user.role });

    return {
      ...tokens,
      user: {
        id: user.id,
        name: user.name,
        emailOrPhone: user.emailOrPhone,
        role: user.role,
      },
    };
  }

  /** Refresh access token using a refresh token */
  async refresh(refreshToken: string): Promise<AuthTokens> {
    try {
      const payload = this.jwt.verify<JwtPayload>(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });

      // Verify user still exists
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      return this.generateTokens({ sub: user.id, role: user.role });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  /** Get current user profile from JWT payload */
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        emailOrPhone: true,
        role: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return user;
  }

  /** Generate access + refresh token pair */
  private async generateTokens(payload: JwtPayload): Promise<AuthTokens> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: process.env.JWT_SECRET,
        expiresIn: '15m',
      }),
      this.jwt.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET,
        expiresIn: '7d',
      }),
    ]);

    return { accessToken, refreshToken };
  }
}
