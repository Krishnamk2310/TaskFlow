const Joi = require("joi");

const createTaskSchema = Joi.object({
  title: Joi.string().min(1).max(120).trim().required().messages({
    "string.min": "Title cannot be empty",
    "string.max": "Title cannot exceed 120 characters",
    "any.required": "Title is required",
  }),
  description: Joi.string().max(1000).trim().allow("", null).optional(),
  status: Joi.string()
    .valid("todo", "in_progress", "done")
    .default("todo"),
  priority: Joi.string().valid("low", "medium", "high").default("medium"),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().min(1).max(120).trim().optional(),
  description: Joi.string().max(1000).trim().allow("", null).optional(),
  status: Joi.string().valid("todo", "in_progress", "done").optional(),
  priority: Joi.string().valid("low", "medium", "high").optional(),
}).min(1); // at least one field required

const taskQuerySchema = Joi.object({
  status: Joi.string().valid("todo", "in_progress", "done").optional(),
  priority: Joi.string().valid("low", "medium", "high").optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  sort: Joi.string().valid("created_at", "updated_at", "priority", "title").default("created_at"),
  order: Joi.string().valid("asc", "desc").default("desc"),
});

module.exports = { createTaskSchema, updateTaskSchema, taskQuerySchema };
