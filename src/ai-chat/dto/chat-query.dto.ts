import { IsNotEmpty, IsString } from 'class-validator';

export class ChatQueryDto {
  @IsNotEmpty()
  @IsString()
  question: string;
}
