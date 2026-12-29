import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import {APIErrorCommon} from "../types/error.ts";

interface TokenPayLoad {
    user_id: string;
    username: string;
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
        return res.status(401).json({ failed: true, code: "NOT_AUTHENTICATED" } as APIErrorCommon);
    }

    try{
        const decoded = jwt.verify(token, "secret");
        if(typeof decoded === "string" || !("user_id" in decoded && "username" in decoded)){
            return res.status(401).json({ failed: true, code: "NOT_AUTHENTICATED" } as APIErrorCommon);
        }
        req.user = decoded as TokenPayLoad;
        next();
    } catch (error) {
        return res.status(401).json({ failed: true, code: "NOT_AUTHENTICATED" } as APIErrorCommon);
    }
}