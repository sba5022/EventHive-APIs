import dotenv from "dotenv";
import app from "./app";
import env from "./config/env";
dotenv.config();
const PORT = process.env.PORT || 5000;
const startServer = async () => {
    try {
        app.listen(PORT, () => {
            console.log(`EventHive server is running on port ${env.PORT}`);
        });
    }
    catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
};
startServer();
//# sourceMappingURL=server.js.map