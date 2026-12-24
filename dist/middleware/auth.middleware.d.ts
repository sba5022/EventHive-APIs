import type { Request, Response, NextFunction } from "express";
type UserRole = "attendee" | "organizer";
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: number;
                role: UserRole;
            };
        }
    }
}
export declare const authenticateToken: (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
export declare const authorizeRoles: (...roles: UserRole[]) => (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export {};
//# sourceMappingURL=auth.middleware.d.ts.map