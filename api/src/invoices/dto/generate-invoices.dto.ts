import { IsEnum, IsOptional, IsUUID } from "class-validator";
import { Form } from "../../generated/prisma/enums.js";

export class GenerateInvoicesDto {
  @IsUUID()
  termId: string;

  // Leave out to generate for every form that has a fee structure.
  @IsOptional()
  @IsEnum(Form)
  form?: Form;
}