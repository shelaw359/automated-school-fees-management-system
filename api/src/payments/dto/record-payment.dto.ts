import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  MinLength,
  ValidateIf,
} from "class-validator";
import { PaymentMethod } from "../../generated/prisma/enums.js";

export class RecordPaymentDto {
  @IsUUID()
  invoiceId: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(10000000)
  amount: number;

  @IsEnum(PaymentMethod)
  method: PaymentMethod;

  // Cash may go without a reference; bank and M-Pesa payments must have one.
  @ValidateIf(
    (payment: RecordPaymentDto) =>
      payment.method !== PaymentMethod.CASH || payment.reference !== undefined,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(40)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}