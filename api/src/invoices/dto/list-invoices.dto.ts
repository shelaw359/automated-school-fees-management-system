import { Type } from "class-transformer";
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { Form, InvoiceStatus } from "../../generated/prisma/enums.js";

export class ListInvoicesDto {
  @IsOptional()
  @IsUUID()
  termId?: string;

  @IsOptional()
  @IsEnum(Form)
  form?: Form;

  @IsOptional()
  @IsUUID()
  streamId?: string;

  @IsOptional()
  @IsEnum(InvoiceStatus)
  status?: InvoiceStatus;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}