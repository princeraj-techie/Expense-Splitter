import Joi from 'joi';

export const createMember = {
  body: Joi.object().keys({
    name: Joi.string().trim().min(1).max(120).required().messages({
      'string.empty': 'Member name is required',
      'string.max': 'Member name cannot exceed 120 characters',
    }),
    email: Joi.string().trim().lowercase().email().allow('', null).optional().messages({
      'string.email': 'Please enter a valid email address',
    }),
    avatarColor: Joi.string()
      .pattern(/^#[0-9A-Fa-f]{6}$/)
      .optional(),
  }),
};

export const updateMember = {
  params: Joi.object().keys({
    memberId: Joi.string().uuid().required(),
  }),
  body: Joi.object()
    .keys({
      name: Joi.string().trim().min(1).max(120).optional(),
      email: Joi.string().trim().lowercase().email().allow('', null).optional(),
      avatarColor: Joi.string()
        .pattern(/^#[0-9A-Fa-f]{6}$/)
        .optional(),
    })
    .min(1),
};

export const memberIdParam = {
  params: Joi.object().keys({
    memberId: Joi.string().uuid().required(),
  }),
};
