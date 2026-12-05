import { Controller, Get } from "@nestjs/common";
import { AppService } from "./app.service.js";
import { Public } from "./auth/public.decorator.js";

@Public()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // Used by the hosting platform to check the app is running.
  @Get("health")
  health() {
    return { status: "ok" };
  }
}