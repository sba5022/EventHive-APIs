// import { Pool } from "pg";
// import dotenv from "dotenv";
// dotenv.config();
// const pool = new Pool({
//   connectionString: process.env.DATABASE_URL,
// });
// pool.on("connect", () => {
//   console.log("PostgreSQL connected successfully");
// });
// pool.on("error", (error) => {
//   console.error("Unexpected PostgreSQL error:", error);
// });
// export default pool;
import { Pool } from "pg";
import env from "./env";
const pool = new Pool({
    connectionString: env.DATABASE_URL,
});
pool.on("connect", () => {
    console.log("Connected to PostgreSQL");
});
pool.on("error", (error) => {
    console.error("Unexpected database error:", error);
});
export default pool;
//# sourceMappingURL=db.js.map