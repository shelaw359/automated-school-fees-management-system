import { IsString, Matches, MaxLength, MinLength } from "class-validator";
import {
  PASSWORD_MESSAGE,
  PASSWORD_RULE,
} from "../../users/users.constants.js";

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  currentPassword: string;

  @IsString()
  @Matches(PASSWORD_RULE, { message: PASSWORD_MESSAGE })
  newPassword: string;
}