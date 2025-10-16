import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { RegistrationModule } from './registration/registration.module';
import { AiChatModule } from './ai-chat/ai-chat.module';
import { User } from './registration/entities/user.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      username: process.env.DB_USERNAME || 'bootcamp_user',
      password: process.env.DB_PASSWORD || 'bootcamp_pass',
      database: process.env.DB_DATABASE || 'bootcamp_db',
      entities: [User],
      synchronize: true,
    }),
    RegistrationModule,
    AiChatModule,
  ],
})
export class AppModule {}
