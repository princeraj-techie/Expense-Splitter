import express from 'express';
import { authRoutes } from '../../modules/auth';
import { healthRoutes } from '../../modules/health';
import { memberRoutes } from '../../modules/member';
import { expenseRoutes } from '../../modules/expense';
import { settlementRoutes } from '../../modules/settlement';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/health', healthRoutes);
router.use('/members', memberRoutes);
router.use('/expenses', expenseRoutes);
router.use('/', settlementRoutes);

export default router;
