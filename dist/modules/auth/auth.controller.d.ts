import type { Request, Response } from "express";
declare const signup: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
declare const login: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const authController: {
    signup: typeof signup;
    login: typeof login;
};
export {};
//# sourceMappingURL=auth.controller.d.ts.map