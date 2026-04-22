const { query } = require("../config/db");


const getAllUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const countResult = await query("SELECT COUNT(*) FROM users");
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await query(
      `SELECT id, name, email, role, created_at, updated_at
       FROM users
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.json({
      status: "success",
      data: {
        users: rows,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
      },
    });
  } catch (err) {
    next(err);
  }
};


const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!["user", "admin"].includes(role)) {
      return res.status(422).json({
        status: "error",
        message: "Role must be 'user' or 'admin'.",
      });
    }

    // Prevent self-demotion
    if (req.params.id === req.user.id && role !== "admin") {
      return res.status(400).json({
        status: "error",
        message: "You cannot demote yourself.",
      });
    }

    const { rows } = await query(
      `UPDATE users SET role = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, name, email, role`,
      [role, req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({ status: "error", message: "User not found." });
    }

    res.json({
      status: "success",
      message: `Role updated to '${role}'.`,
      data: { user: rows[0] },
    });
  } catch (err) {
    next(err);
  }
};


const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        status: "error",
        message: "You cannot delete your own account.",
      });
    }

    const { rowCount } = await query("DELETE FROM users WHERE id = $1", [
      req.params.id,
    ]);

    if (!rowCount) {
      return res.status(404).json({ status: "error", message: "User not found." });
    }

    res.json({ status: "success", message: "User deleted." });
  } catch (err) {
    next(err);
  }
};


const getStats = async (req, res, next) => {
  try {
    const [users, tasks, taskStatus] = await Promise.all([
      query("SELECT COUNT(*) FROM users"),
      query("SELECT COUNT(*) FROM tasks"),
      query("SELECT status, COUNT(*) FROM tasks GROUP BY status"),
    ]);

    const statusMap = {};
    taskStatus.rows.forEach((r) => (statusMap[r.status] = parseInt(r.count)));

    res.json({
      status: "success",
      data: {
        stats: {
          totalUsers: parseInt(users.rows[0].count),
          totalTasks: parseInt(tasks.rows[0].count),
          tasksByStatus: {
            todo: statusMap.todo || 0,
            in_progress: statusMap.in_progress || 0,
            done: statusMap.done || 0,
          },
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllUsers, updateUserRole, deleteUser, getStats };
