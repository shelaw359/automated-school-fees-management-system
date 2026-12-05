import { IsString, MaxLength, MinLength } from "class-validator";

export class CreateStreamDto {
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  name: string;
}