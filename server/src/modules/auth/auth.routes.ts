import { Router } from "express";
import { googleSignIn, logout, refresh } from "./auth.controller.js";

const authRouter: Router = Router();

authRouter.post("/google", googleSignIn);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);

export default authRouter;
