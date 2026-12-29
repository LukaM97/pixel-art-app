import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';
import { AppDataSource } from "../db.ts";
import { User } from '../entities/User.ts';
import type { UserCreationRes, LoginRes } from '../types/res/authResponses.ts';
import type {APIErrorCommon} from "../types/error.ts";

const userRepo = AppDataSource.getRepository(User);

export const getusers = async (req: Request, res: Response) => {
    try {
        const users = await userRepo.find();
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({message: "Error fetching users, " + error});
    }
}

export const register = async (req: Request, res: Response) => {
    try{
        const validatedData = req.body;
        const hashedPassword = await bcrypt.hash(validatedData.password, 10);
    
        //TODO : Check for bearer in authHeader
        if(req.body.token){
            return res.status(400).json(
                { 
                    failed: true,
                    code: "LOGGED_IN" 
                } as APIErrorCommon
            );
        }

        if(await userRepo.findOneBy({username: validatedData.username})){
            return res.status(400).json(
                { 
                    failed: true,
                    code: "DUPLICATE_USERNAME" 
                } as APIErrorCommon
            );
        }

        const newUser = userRepo.create({
            username: validatedData.username,
            password: hashedPassword
        });
        await userRepo.save(newUser);
        res.status(201).json(
            { 
                failed: false, 
                user_id: newUser.id 
            } as UserCreationRes
        );
    } catch (error) {
        res.status(400).json({ failed: true, code: "INTERNAL_ERROR" } as APIErrorCommon);
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const validatedData = req.body;
        const user = await userRepo.findOneBy({
            username: validatedData.username
        });

        //TODO : Check for bearer in authHeader
        if(req.body.token){
            return res.status(400).json(
                { 
                    failed: true,
                    code: "LOGGED_IN" 
                } as APIErrorCommon
            );
        }

        if(!user || !(await bcrypt.compare(validatedData.password, user.password))){
            return res.status(401).json({ failed: true, code: "INCORRECT_CREDENTIALS" } as APIErrorCommon);
        }
        const token = jwt.sign({ user_id: user.id, username: user.username }, "secret", { expiresIn: '1h' });
        res.status(200).json(
            { 
                failed: false, 
                token, 
                user_id: user.id, 
                username: user.username 
            } as LoginRes
        );
    } catch (error) {
        res.status(400).json({ error: "Error logging in, " + error });
    }
}