import {
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Query,
} from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Public } from "../auth/public.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { ListRemindersDto } from "./dto/list-reminders.dto.js";
import { RemindersService } from "./reminders.service.js";

@Controller("reminders")
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Roles(Role.BURSAR, Role.ADMIN, Role.PRINCIPAL)
  @Get("preview")
  preview() {
    return this.remindersService.preview();
  }

  @Roles(Role.BURSAR, Role.ADMIN, Role.PRINCIPAL)
  @Get()
  list(@Query() query: ListRemindersDto) {
    return this.remindersService.list(query);
  }

  // The "Send reminders now" button.
  @Roles(Role.BURSAR, Role.ADMIN)
  @Post("run")
  @HttpCode(200)
  run(@CurrentUser() actor: AuthUser) {
    return this.remindersService.run("MANUAL", actor);
  }

  // Called each morning by the GitHub schedule. Public, but needs the secret key.
  @Public()
  @Post("run-scheduled")
  @HttpCode(200)
  runScheduled(@Headers("x-cron-secret") secret?: string) {
    this.remindersService.verifyCronSecret(secret);
    return this.remindersService.run("SCHEDULED");
  }
}

// The parent portal. The parent id always comes from the login token.
@Roles(Role.PARENT)
@Controller("my/reminders")
export class MyRemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Get()
  list(@CurrentUser() parent: AuthUser) {
    return this.remindersService.listForParent(parent.id);
  }
}