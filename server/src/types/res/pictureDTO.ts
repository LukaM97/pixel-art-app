import { BasePictureDto } from '../req/basePictureDTO.ts';

export type PictureDto = BasePictureDto & {
  picture_id: string;
  author: {
    user_id: string;
    username: string;
  };
  created_at: string;
  updated_at: string;
};