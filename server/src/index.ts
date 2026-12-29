import "reflect-metadata";
import express from "express";
import { createServer } from "http";
import cors from "cors";
import authRoutes from "./routes/auth.ts";
import pictureRoutes from "./routes/pictures.ts";
import { AppDataSource } from "./db.ts";

const app = express();
const httpServer = createServer(app);

app.use(cors
    ({
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"],
    })
);

app.use(express.json());
app.use("/auth", authRoutes);
app.use("/pictures", pictureRoutes);

AppDataSource.initialize()
    .then(() => {
        console.log("Database connected");

        httpServer.listen(3000, () => {
            console.log("Server is running on port 3000");
        });
    })
    .catch((error) => {
        console.error("Error connecting to the database", error);
    });