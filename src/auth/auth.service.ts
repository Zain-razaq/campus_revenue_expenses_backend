import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const user = await this.users.register(
      dto.email,
      dto.password,
      dto.fullName,
    );
    const access_token = await this.signToken(user);
    return { access_token, user };
  }

  async login(dto: LoginDto) {
    const user = await this.users.validateCredentials(dto.email, dto.password);
    const access_token = await this.signToken(user);
    return { access_token, user };
  }

  private signToken(user: { id: number; email: string; role: string }) {
    return this.jwt.signAsync({
      sub: String(user.id),
      email: user.email,
      role: user.role,
    });
  }
}
