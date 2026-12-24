declare const createBooking: (eventId: number, attendeeId: number, ticketsBooked: number) => Promise<any>;
declare const getUserBookings: (attendeeId: number) => Promise<any[]>;
declare const cancelBooking: (bookingId: number, attendeeId: number) => Promise<any>;
export declare const bookingService: {
    createBooking: typeof createBooking;
    getUserBookings: typeof getUserBookings;
    cancelBooking: typeof cancelBooking;
};
export {};
//# sourceMappingURL=booking.service.d.ts.map