import { Request, Response } from "express";
import { AppDataSource } from "../db.ts";
import { PictureDto } from "../types/res/pictureDto.ts";
import { Picture } from "../entities/Picture.ts";
import type { NewPictureRes } from "../types/res/newPictureRes.ts";
import { APIErrorCommon } from "../types/error.ts";
import { PictureListingPage } from "../types/res/pictureListingPage.ts";
import { GetPictureRes } from "../types/res/getPictureRes.ts";
import { UpdatePictureRes } from "../types/res/updatePictureRes.ts";
import { User } from "../entities/User.ts";
import { listPicturesQuerySchema } from "../zodSchemas.ts";

const pictureRepo = AppDataSource.getRepository(Picture);

export const getPictures = async (req: Request, res: Response) => {
    try {
        const parsed = listPicturesQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return res.status(400).json({
                failed: true,
                code: "INVALID_DATA",
            } as APIErrorCommon);
        }
        const { limit, page, author, older_first } = parsed.data;
        const skip = (page - 1) * limit;

        //vrati author id ako postoji inace vrati prazan objekat
        const author_id = author
            ? { author: { id: author } }
            : {};

        const [pictures, total] = await pictureRepo.findAndCount({
            where: author_id,
            relations: { author: true },
            order: {
                created_at: older_first ? "ASC" : "DESC",
            },
            take: limit,
            skip,
        });
        const pictureDtos = pictures.map(toPictureDto);
        res.status(200).json(
            {
                pictures: pictureDtos,
                total: total,
            } as PictureListingPage
        );
    } catch (error) {
        res.status(500).json({message: "Error fetching pictures, " + error});
    }
}

export const getPictureById = async (req: Request, res: Response) => {
    try {
        const pictureId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!pictureId) {
            return res.status(400).json({
                failed: true,
                code: "INVALID_DATA"
            } as APIErrorCommon);
        }
        const picture = await pictureRepo.findOne({
            where: { picture_id: pictureId },
            relations: { author: true },
        });
        if (!picture) {
            return res.status(404).json(
                {
                    failed: true,
                    code: "NO_SUCH_ENTITY"
                } as APIErrorCommon
            );
        }
        res.status(200).json(
            {
                failed: false,
                picture: toPictureDto(picture)
            } as GetPictureRes
        );
    } catch (error) {
        res.status(500).json({message: "Error fetching picture by ID, " + error});
    }
}

export const uploadPicture = async (req: Request, res: Response) => {
    try {
        const newPicture = pictureRepo.create({
      name: req.body.name,
      picture_data: req.body.picture_data,
      author: { id: req.user!.user_id } as User,
    });
        await pictureRepo.save(newPicture);
        res.status(201).json(
            {
                failed: false,
                picture_id: newPicture.picture_id
            } as NewPictureRes
        );

    } catch (error) {
        res.status(400).json({message: "Error uploading picture"});
    }
}

export const updatePicture = async (req: Request, res: Response) => {
    const pictureId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!pictureId) {
        return res.status(400).json({
            failed: true,
            code: "INVALID_DATA"
        } as APIErrorCommon);
    }
    const picture = await pictureRepo.findOne({
        where: { picture_id: pictureId },
        relations: { author: true },
    });
    if(!picture){
        return res.status(404).json(
            {
                failed: true,
                code: "NO_SUCH_ENTITY"
            } as APIErrorCommon
        );
    }
    if(req.user?.user_id !== picture.author.id){
        return res.status(403).json(
            {
                failed: true,
                code: "NOT_YOURS"
            } as APIErrorCommon
        );
    }
    
    if(!validatePicture(req)){
        return res.status(400).json(
            {
                failed: true,
                code: "INVALID_DATA"
            } as APIErrorCommon
        );
    }
    const validatedData = req.body;

    picture.name = validatedData.name;
    picture.picture_data = validatedData.picture_data;
    await pictureRepo.save(picture);
    res.status(200).json(
        {
            failed: false
        } as UpdatePictureRes
    );
}

export const deletePicture = async (req: Request, res: Response) => {
    const pictureId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    if(!pictureId){
        return res.status(400).json(
            {
                failed: true,
                code: "INVALID_DATA"
            } as APIErrorCommon
        );
    }

    const picture = await pictureRepo.findOne({
        where: { picture_id: pictureId },
        relations: { author: true },
    });
    if(!picture){
        return res.status(404).json(
            {
                failed: true,
                code: "NO_SUCH_ENTITY"
            } as APIErrorCommon
        );
    }
    if(req.user?.user_id !== picture.author.id){
        return res.status(403).json(
            {
                failed: true,
                code: "NOT_YOURS"
            } as APIErrorCommon
        );
    }

    await pictureRepo.remove(picture);
    res.status(200).json(
        {
            failed: false
        } as UpdatePictureRes
    );
}

function toPictureDto(picture: Picture): PictureDto {
    return {
        picture_id: picture.picture_id,
        name: picture.name,
        picture_data: picture.picture_data,
        author: {
            user_id: picture.author?.id ?? "",
            username: picture.author?.username ?? "",
        },
        created_at:
            picture.created_at instanceof Date
                ? picture.created_at.toISOString()
                : String(picture.created_at),
        updated_at:
            picture.updated_at instanceof Date
                ? picture.updated_at.toISOString()
                : String(picture.updated_at),
    };
}

function validatePicture(requestData: Request): boolean {
    if(!requestData.body || !requestData.body.name || !requestData.body.picture_data){
        return false;
    }
    
    const name = requestData.body.name;
    const picture_data = requestData.body.picture_data;

    if (!name || !picture_data) {
        return false;
    }

    if (typeof name !== "string" || !Array.isArray(picture_data)) {
        return false;
    }

    return true;
}