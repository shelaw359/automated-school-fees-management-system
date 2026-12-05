import {
  IsEnum,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { Form } from "../../generated/prisma/enums.js";

export class CreateStudentDto {
  // Letters, digits, "/" and "-", for example 2026/001
  @Matches(/^[A-Za-z0-9][A-Za-z0-9/-]{2,19}$/, {
    message:
      "Admission number must be 3 to 20 characters: letters, digits, / or -",
  })
  admissionNumber: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  firstName: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  lastName: string;

  @IsEnum(Form)
  form: Form;

  @IsUUID()
  streamId: string;

  @IsUUID()
  guardianId: string;
}