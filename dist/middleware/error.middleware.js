export class AppError extends Error {
    statusCode;
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.name = "AppError";
    }
}
export const errorHandler = (error, req, res, next) => {
    console.error("Error:", error.message);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Internal Server Error"
            : error.message,
    });
};
//# sourceMappingURL=error.middleware.js.map