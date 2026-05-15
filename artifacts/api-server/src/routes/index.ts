import { Router, type IRouter } from "express";
import healthRouter        from "./health.js";
import authRouter          from "./auth.js";
import adminUsersRouter    from "./admin-users.js";
import aiUsersRouter       from "./ai-users.js";
import filesRouter         from "./files.js";
import formWorkflowsRouter from "./form-workflows.js";
import whatsappRouter      from "./whatsapp.js";
import dashboardRouter     from "./dashboard.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(adminUsersRouter);
router.use(aiUsersRouter);
router.use(filesRouter);
router.use(formWorkflowsRouter);
router.use(whatsappRouter);
router.use(dashboardRouter);

export default router;
