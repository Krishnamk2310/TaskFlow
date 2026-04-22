const router = require("express").Router();
const authRoutes = require("./v1/auth.routes");
const tasksRoutes = require("./v1/tasks.routes");
const adminRoutes = require("./v1/admin.routes");

// API v1
router.use("/v1/auth", authRoutes);
router.use("/v1/tasks", tasksRoutes);
router.use("/v1/admin", adminRoutes);

// Future: router.use("/v2/...", v2Routes);

module.exports = router;
