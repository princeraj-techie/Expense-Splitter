import express from 'express';
import auth from '../../common/middlewares/auth.middleware';
import * as settlementController from './settlement.controller';

const router = express.Router();

router.use(auth());

router.get('/dashboard', settlementController.getDashboard);
router.get('/balances', settlementController.getBalances);
router.get('/settlements', settlementController.getSettlements);

export default router;
