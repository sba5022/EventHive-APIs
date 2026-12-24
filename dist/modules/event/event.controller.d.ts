import type { Request, Response } from "express";
declare const createEvent: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
declare const getAllEvents: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
declare const getSingleEvent: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
declare const updateEvent: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
declare const deleteEvent: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const eventController: {
    createEvent: typeof createEvent;
    getAllEvents: typeof getAllEvents;
    getSingleEvent: typeof getSingleEvent;
    updateEvent: typeof updateEvent;
    deleteEvent: typeof deleteEvent;
};
export {};
//# sourceMappingURL=event.controller.d.ts.map