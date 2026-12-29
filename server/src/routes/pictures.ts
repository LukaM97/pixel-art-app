import express from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.ts';
import { deletePicture, getPictureById, getPictures, updatePicture, uploadPicture } from '../controllers/pictureController.ts';

const router = express.Router();

router.get('/', getPictures);
router.get('/:id', getPictureById);
router.post('/', authMiddleware, uploadPicture);
router.put('/:id', authMiddleware, updatePicture);
router.delete('/:id', authMiddleware, deletePicture);

export default router;