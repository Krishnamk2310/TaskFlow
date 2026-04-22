const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "TaskFlow API",
      version: "1.0.0",
      description:
        "Scalable REST API with JWT Authentication & Role-Based Access Control. Built with Node.js, Express, and PostgreSQL.",
      contact: { name: "API Support", email: "support@taskflow.dev" },
    },
    servers: [
      {
        url: "http://localhost:5000/api/v1",
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter JWT token (from /auth/login response)",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            role: { type: "string", enum: ["user", "admin"] },
            created_at: { type: "string", format: "date-time" },
          },
        },
        Task: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            title: { type: "string" },
            description: { type: "string" },
            status: {
              type: "string",
              enum: ["todo", "in_progress", "done"],
            },
            priority: { type: "string", enum: ["low", "medium", "high"] },
            user_id: { type: "string", format: "uuid" },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        Error: {
          type: "object",
          properties: {
            status: { type: "string", example: "error" },
            message: { type: "string" },
          },
        },
        Success: {
          type: "object",
          properties: {
            status: { type: "string", example: "success" },
            message: { type: "string" },
            data: { type: "object" },
          },
        },
      },
    },
    tags: [
      { name: "Auth", description: "Registration, login, profile" },
      { name: "Tasks", description: "CRUD operations on tasks" },
      { name: "Admin", description: "Admin-only user management" },
    ],
  },
  apis: ["./src/routes/v1/*.js"],
};

module.exports = swaggerJsdoc(options);
