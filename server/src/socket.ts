import { Server } from "socket.io";
import { AppDataSource } from "./db.ts";
import { Picture } from "./entities/Picture.ts";
import jwt from "jsonwebtoken";

const activeUsersByPicture = new Map<
    string,
    Map<string, { socketId: string; userId: string; username: string; row: number; col: number }>
>();

export const setupSocket = (io: Server) => {
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error("Authentication error"));
        }

        try {
            const decoded = jwt.verify(token, "secret") as {
                user_id: string;
                username: string;
            };
            if (typeof decoded === "string" || !("user_id" in decoded && "username" in decoded)) {
                return next(new Error("Authentication error"));
            }
            socket.data.user = decoded;
            next();
        } catch (error) {
            return next(new Error("Authentication error"));
        }
    });

    io.on("connection", (socket) => {
        console.log(`User connected: ${socket.data.user.username}`);

        const user = socket.data.user;

        socket.on("join_picture_room", async (data: { pictureId: string }) => {
            try{
                const pictureRepo = AppDataSource.getRepository(Picture);
                const picture = await pictureRepo.findOneBy({ picture_id: data.pictureId });
                if(!picture){
                    socket.emit("error", { message: "Picture not found" });
                    return;
                }

                const roomName = `picture_${data.pictureId}`;
                socket.join(roomName);
                socket.emit("joined_room", { room: roomName });

                if(!activeUsersByPicture.has(data.pictureId)){
                    activeUsersByPicture.set(data.pictureId, new Map());
                }
                const activeUsers = activeUsersByPicture.get(data.pictureId)!;
                activeUsers.set(socket.id, {
                    socketId: socket.id,
                    userId: user.user_id,
                    username: user.username,
                    row: 0,
                    col: 0
                });

                const users_in_room = Array.from(activeUsers.values()).filter((p) => p.socketId !== socket.id);
                socket.emit("room_users", { users: users_in_room });
                socket.to(roomName).emit("user_joined", user.username);
            } catch (error) {
                console.error("Error joining room:", error);
                socket.emit("error", { message: "Error joining room" });
            }
        });

        socket.on("disconnect", () => {
            console.log(`User disconnected: ${user.username}`);

            for (const [pictureId, roomUsers] of activeUsersByPicture.entries()) {
                if (roomUsers.has(socket.id)) {
                    roomUsers.delete(socket.id);
                    socket.to(`picture:${pictureId}`).emit("user_left", { socketId: socket.id });
                    if (roomUsers.size === 0) {
                        activeUsersByPicture.delete(pictureId);
                    }
                }
            }
        });
    });
}