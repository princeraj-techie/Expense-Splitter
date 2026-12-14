import Joi from 'joi';

export const register = {
  body: Joi.object().keys({
    name: Joi.string().trim().min(2).max(120).required().messages({
      'string.min': 'Name must be at least 2 characters',
      'string.empty': 'Name is required',
    }),
    email: Joi.string().trim().lowercase().email().max(255).required().messages({
      'string.email': 'Please enter a valid email address',
      'string.empty': 'Email is required',
    }),
    password: Joi.string().min(6).max(128).required().messages({
      'string.min': 'Password must be at least 6 characters',
      'string.empty': 'Password is required',
    }),
  }),
};

export const login = {
  body: Joi.object().keys({
    email: Joi.string().trim().lowercase().email().required().messages({
      'string.email': 'Please enter a valid email address',
      'string.empty': 'Email is required',
    }),
    password: Joi.string().required().messages({
      'string.empty': 'Password is required',
    }),
  }),
};

export const logout = {
  body: Joi.object().keys({
    sessionToken: Joi.string().optional(),
  }),
};

export const refreshTokens = {
  body: Joi.object().keys({
    refreshToken: Joi.string().required(),
  }),
};
