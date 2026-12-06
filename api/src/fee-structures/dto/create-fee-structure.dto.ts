import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { Form } from "../../generated/prisma/enums.js";
import { FeeItemDto } from "./fee-item.dto.js";

export class CreateFeeStructureDto {
  @IsEnum(Form)
  form: Form;

  @IsUUID()
  termId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => FeeItemDto)
  items: FeeItemDto[];
}