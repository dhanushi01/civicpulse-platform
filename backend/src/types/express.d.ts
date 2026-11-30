import { UserRole } from "../models/User";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        role: UserRole;
      };
      validatedQuery?: Record<string, unknown>;
    }
  }
}

export {};
