import { Body, Controller, Get, Post } from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { CreateStreamDto } from "./dto/create-stream.dto.js";
import { StreamsService } from "./streams.service.js";

@Controller("streams")
export class StreamsController {
  constructor(private readonly streamsService: StreamsService) {}

  // Any logged-in user may list streams (needed for dropdowns).
  @Get()
  list() {
    return this.streamsService.list();
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateStreamDto, @CurrentUser() actor: AuthUser) {
    return this.streamsService.create(dto, actor);
  }
}