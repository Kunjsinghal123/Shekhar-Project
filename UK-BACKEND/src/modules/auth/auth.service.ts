import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { AdminRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

interface JwtAdminPayload {
  id: number;
  email: string;
  role: AdminRole;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateAdmin(email: string, password: string) {
    const admin = await this.prisma.admin.findUnique({ where: { email } });
    const hash = admin?.password || '$2b$10$invalidhashinvalidhashinvalidhash12';
    const isMatch = await bcrypt.compare(password, hash);
    if (!admin || !admin.isActive || !isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return { id: admin.id, email: admin.email, role: admin.role };
  }

  async login(admin: JwtAdminPayload) {
    const payload = { sub: admin.id, role: admin.role };
    const access_token = this.jwtService.sign(payload);
    return { access_token, user: { id: admin.id, email: admin.email, role: admin.role } };
  }

  async register(data: { email: string; password: string; name?: string; role?: AdminRole }) {
    const existing = await this.prisma.admin.findUnique({ where: { email: data.email } });
    if (existing) throw new UnauthorizedException('Email already exists');
    const hashedPassword = await bcrypt.hash(data.password, 10);
    return this.prisma.admin.create({
      data: {
        email: data.email,
        password: hashedPassword,
        name: data.name,
        role: data.role || AdminRole.ADMIN,
        isActive: true,
      },
    });
  }
}