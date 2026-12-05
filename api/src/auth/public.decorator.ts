import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";

/** Marks a route (or controller) as open to everyone, with no login required. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);