import { IsString, Matches } from "class-validator";
import { PASSWORD_MESSAGE, PASSWORD_RULE } from "../users.constants.js";

export class ResetPasswordDto {
  @IsString()
  @Matches(PASSWORD_RULE, { message: PASSWORD_MESSAGE })
  newPassword: string;
}