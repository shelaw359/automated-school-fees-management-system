import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from "class-validator";
import { Form, StudentStatus } from "../../generated/prisma/enums.js";

// A student's stream is permanent, so it is deliberately not editable here.
export class UpdateStudentDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  lastName?: string;

  @IsOptional()
  @IsEnum(Form)
  form?: Form;

  @IsOptional()
  @IsUUID()
  guardianId?: string;

  @IsOptional()
  @IsEnum(StudentStatus)
  status?: StudentStatus;
}