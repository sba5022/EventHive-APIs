interface CreateEventData {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
}
declare const createEvent: (eventData: CreateEventData, organizerId: number) => Promise<any>;
declare const getAllEvents: (search?: string) => Promise<any[]>;
declare const getSingleEvent: (eventId: number) => Promise<any>;
declare const updateEvent: (eventId: number, organizerId: number, eventData: Partial<CreateEventData>) => Promise<any>;
declare const deleteEvent: (eventId: number, organizerId: number) => Promise<null>;
export declare const eventService: {
    createEvent: typeof createEvent;
    getAllEvents: typeof getAllEvents;
    getSingleEvent: typeof getSingleEvent;
    updateEvent: typeof updateEvent;
    deleteEvent: typeof deleteEvent;
};
export {};
//# sourceMappingURL=event.service.d.ts.map