import type { PictureDto } from "./pictureDTO.ts";

export type PictureListingPage = {
    pictures: PictureDto[];
    total: number;
}