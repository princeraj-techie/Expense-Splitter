import httpStatus from 'http-status';
import { Request, Response } from 'express';
import catchAsync from '../../common/utils/catchAsync';
import { getMessage } from '../../common/utils/messages';
import * as memberService from './member.service';

export const listMembers = catchAsync(async (req: Request, res: Response) => {
  const { data: members, cacheStatus } = await memberService.listMembers(req.user!.id);
  res.setHeader('X-Cache', cacheStatus);
  res.status(httpStatus.OK).send({ members, total: members.length });
});

export const createMember = catchAsync(async (req: Request, res: Response) => {
  const member = await memberService.createMember(req.user!.id, req.body);
  res.status(httpStatus.CREATED).send({
    member,
    message: getMessage('member.CREATED'),
  });
});

export const updateMember = catchAsync(async (req: Request, res: Response) => {
  const member = await memberService.updateMember(
    req.user!.id,
    String(req.params.memberId),
    req.body,
  );
  res.status(httpStatus.OK).send({
    member,
    message: getMessage('member.UPDATED'),
  });
});

export const deleteMember = catchAsync(async (req: Request, res: Response) => {
  await memberService.deleteMember(req.user!.id, String(req.params.memberId));
  res.status(httpStatus.OK).send({
    message: getMessage('member.DELETED'),
  });
});
