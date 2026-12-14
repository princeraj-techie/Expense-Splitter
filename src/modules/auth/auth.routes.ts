import express from 'express';
import validate from '../../common/middlewares/validate.middleware';
import auth from '../../common/middlewares/auth.middleware';
import * as authValidation from './auth.validation';
import * as authController from './auth.controller';

const router = express.Router();

router.post('/register', validate(authValidation.register), authController.register);
router.post('/login', validate(authValidation.login), authController.login);
router.post('/logout', auth(), validate(authValidation.logout), authController.logoutHandler);
router.post('/logout-all', auth(), authController.logoutAll);
router.post('/refresh-tokens', validate(authValidation.refreshTokens), authController.refreshTokens);
router.get('/me', auth(), authController.authMe);

export default router;
