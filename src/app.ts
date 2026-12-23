
import express from "express";
import authRoutes from "./modules/auth/auth.route";

const app = express();

app.use(express.json());


app.use("/api/v1/auth", authRoutes);

app.get("/", (req, res) => {
  res.send("EventHive API is running!");
});

export default app;
