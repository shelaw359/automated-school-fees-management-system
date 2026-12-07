import { IsUUID } from "class-validator";

export class SummaryQueryDto {
  @IsUUID()
  termId: string;
}