import { Controller, Post, Body, UseGuards, Get, Req, Res } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Request, Response } from 'express';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

interface LoginDto { email: string; password: string; }
interface RegisterDto { email: string; password: string; name?: string; role?: any; }

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register admin' })
  async register(@Body() body: RegisterDto) {
    const admin = await this.authService.register(body);
    return { success: true, message: 'Admin created successfully', user: { id: admin.id, email: admin.email, role: admin.role } };
  }

  @Post('login')
  @ApiOperation({ summary: 'Admin login' })
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) res: Response) {
    const validatedAdmin = await this.authService.validateAdmin(body.email, body.password);
    const { access_token, user } = await this.authService.login(validatedAdmin);
    res.cookie('token', access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 1000 * 60 * 60 * 24,
    });
    return { success: true, message: 'Login successful', access_token, user };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Get current admin profile' })
  getProfile(@Req() req: Request) {
    return { success: true, user: req.user };
  }

  @Post('logout')
  @ApiOperation({ summary: 'Logout' })
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('token');
    return { success: true, message: 'Logged out successfully' };
  }
}