import { authService } from "./auth.service";
const signup = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        if (!req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors: [
                    {
                        field: "body",
                        message: "Request body must be an object",
                    },
                ],
            });
        }
        if (typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            typeof password !== "string" ||
            password.length < 8 ||
            (role !== undefined &&
                !["attendee", "organizer"].includes(role))) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors: [
                    {
                        field: "signup",
                        message: "Please provide valid signup information. Password must be at least 8 characters.",
                    },
                ],
            });
        }
        const user = await authService.signupUser({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            role,
        });
        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: user,
        });
    }
    catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Internal Server Error",
        });
    }
};
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors: [
                    {
                        field: "email/password",
                        message: "Email and password are required",
                    },
                ],
            });
        }
        const result = await authService.loginUser(email.trim().toLowerCase(), password);
        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: result,
        });
    }
    catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Internal Server Error",
        });
    }
};
export const authController = {
    signup,
    login,
};
//# sourceMappingURL=auth.controller.js.map