import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateExampleDto {
  @ApiProperty({ example: 'hello microservice' })
  @IsString()
  @MinLength(1)
  message!: string;
}
