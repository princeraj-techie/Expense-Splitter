import express from 'express';
import auth from '../../common/middlewares/auth.middleware';
import validate from '../../common/middlewares/validate.middleware';
import * as memberValidation from './member.validation';
import * as memberController from './member.controller';

const router = express.Router();

router.use(auth());

router
  .route('/')
  .get(memberController.listMembers)
  .post(validate(memberValidation.createMember), memberController.createMember);

router
  .route('/:memberId')
  .put(validate(memberValidation.updateMember), memberController.updateMember)
  .patch(validate(memberValidation.updateMember), memberController.updateMember)
  .delete(validate(memberValidation.memberIdParam), memberController.deleteMember);

export default router;
