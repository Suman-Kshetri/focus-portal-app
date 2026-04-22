import express from 'express';
import { getUserProfile } from './user.controller.js';

const userRouter: express.Router = express.Router();

userRouter.post('/profile/:username',getUserProfile)

export default userRouter;