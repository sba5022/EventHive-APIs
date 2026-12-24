type UserRole = "attendee" | "organizer";
interface SignupData {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
}
declare const signupUser: (userData: SignupData) => Promise<any>;
declare const loginUser: (email: string, password: string) => Promise<{
    token: never;
    user: {
        id: any;
        name: any;
        email: any;
        role: any;
    };
}>;
export declare const authService: {
    signupUser: typeof signupUser;
    loginUser: typeof loginUser;
};
export {};
//# sourceMappingURL=auth.service.d.ts.map