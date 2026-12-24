import jwt from "jsonwebtoken";
import env from "../config/env";
export const authenticateToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Token missing.",
            });
        }
        const token = authHeader.startsWith("Bearer ")
            ? authHeader.slice(7).trim()
            : authHeader.trim();
        if (!token || token.includes(" ")) {
            return res.status(401).json({
                success: false,
                message: "Invalid authorization header",
            });
        }
        const secret = env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET is not configured");
        }
        const decoded = jwt.verify(token, secret);
        if (typeof decoded === "string" ||
            typeof decoded.id !== "number" ||
            !["attendee", "organizer"].includes(decoded.role)) {
            return res.status(401).json({
                success: false,
                message: "Invalid token",
            });
        }
        req.user = {
            id: decoded.id,
            role: decoded.role,
        };
        next();
    }
    catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token",
            });
        }
        return next(error);
    }
};
export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource",
            });
        }
        next();
    };
};
//# sourceMappingURL=auth.middleware.js.map