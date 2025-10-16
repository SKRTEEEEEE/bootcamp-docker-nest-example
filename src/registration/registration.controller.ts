import { Controller, Post, Get, Body, HttpCode } from '@nestjs/common';
import { RegistrationService } from './registration.service';
import { CreateUserDto } from './dto/create-user.dto';

@Controller('api/v1/registration')
export class RegistrationController {
  constructor(private readonly registrationService: RegistrationService) {}

  @Post()
  @HttpCode(201)
  async register(@Body() createUserDto: CreateUserDto) {
    const user = await this.registrationService.register(createUserDto);
    return {
      message: 'Registration successful',
      data: user,
    };
  }

  @Get()
  async findAll() {
    const users = await this.registrationService.findAll();
    return {
      message: 'Users retrieved successfully',
      data: users,
    };
  }
}
