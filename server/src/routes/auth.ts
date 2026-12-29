import express from 'express';
import { register, login, getusers } from '../controllers/authController.ts';
import { validateSchema } from '../middlewares/zodMiddleware.ts';
import { registerSchema, loginSchema } from '../zodSchemas.ts';

const router = express.Router();

router.get('/users', getusers); // This route is for testing purposes only, remove it in production
router.post('/register', validateSchema(registerSchema), register);
router.post('/login', validateSchema(loginSchema), login);

export default router;