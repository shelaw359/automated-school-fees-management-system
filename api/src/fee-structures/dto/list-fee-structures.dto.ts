import { IsEnum, IsOptional, IsUUID } from "class-validator";
import { Form } from "../../generated/prisma/enums.js";

export class ListFeeStructuresDto {
  @IsOptional()
  @IsUUID()
  termId?: string;

  @IsOptional()
  @IsEnum(Form)
  form?: Form;
}