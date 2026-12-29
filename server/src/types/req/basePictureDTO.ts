import { z } from 'zod';

export const createPictureSchema = z.object({
  name: z.string().trim().min(1, "Picture must contain a name").max(40, "Name can not be longer than 40 characters"),
  picture_data: z.array(z.array(z.string())).min(1, "Matrix cannot be empty").max(24, "Matrix cannot be larger than 24x24")
});

export type BasePictureDto = z.infer<typeof createPictureSchema>;