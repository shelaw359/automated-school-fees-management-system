import { IsDateString, IsString, MaxLength, MinLength } from "class-validator";

export class CreateTermDto {
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  name: string;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsDateString()
  dueDate: string;
}