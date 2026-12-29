import type { PictureDto } from "./pictureDTO.ts";

export type GetPictureRes = {
    failed: false;
    picture: PictureDto;
}