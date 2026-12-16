import express from "express";
import type { Request, Response } from "express";
import { config } from "dotenv";
import { connectDB, disconnectDB } from "./db";

config();

const app = express();
const PORT: number = 5001;

connectDB();

app.get("/", ( req: Request, res: Response ) => {
  res.send(`server running on port ${PORT}`);
});

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});



process.on("unhandledRejection", (err: unknown) => {
  console.error("unhandled rejection:", err);

  server.close(async () => {
    await disconnectDB();
    process.exit(1);
  });
});

process.on("uncaughtException", async (err: unknown) => {
  console.error("uncaught exception:", err);

  await disconnectDB();
  process.exit(1);
});
  

process.on("SIGTERM", () => {
  console.log("SIGTERM detected, shutting down");

  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
});