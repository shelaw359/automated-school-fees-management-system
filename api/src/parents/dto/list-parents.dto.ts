import { IsOptional, IsString, MaxLength } from "class-validator";

export class ListParentsDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  search?: string;
}