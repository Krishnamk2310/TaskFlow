const { query } = require("../config/db");


const getTasks = async (req, res, next) => {
  try {
    const { status, priority, page, limit, sort, order } = req.query;
    const userId = req.user.id;
    const isAdmin = req.user.role === "admin";
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];
    let idx = 1;

    
    if (!isAdmin) {
      conditions.push(`user_id = $${idx++}`);
      values.push(userId);
    }

    if (status) {
      conditions.push(`status = $${idx++}`);
      values.push(status);
    }
    if (priority) {
      conditions.push(`priority = $${idx++}`);
      values.push(priority);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    
    const safeSort = ["created_at", "updated_at", "priority", "title"].includes(sort)
      ? sort
      : "created_at";
    const safeOrder = order === "asc" ? "ASC" : "DESC";

    
    const countResult = await query(
      `SELECT COUNT(*) FROM tasks ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count, 10);

    
    const dataValues = [...values, limit, offset];
    const { rows } = await query(
      `SELECT t.id, t.title, t.description, t.status, t.priority,
              t.user_id, u.name AS owner_name,
              t.created_at, t.updated_at
       FROM tasks t
       JOIN users u ON u.id = t.user_id
       ${where}
       ORDER BY t.${safeSort} ${safeOrder}
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataValues
    );

    res.json({
      status: "success",
      data: {
        tasks: rows,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};


const getTask = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT t.*, u.name AS owner_name
       FROM tasks t JOIN users u ON u.id = t.user_id
       WHERE t.id = $1`,
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({ status: "error", message: "Task not found." });
    }

    const task = rows[0];

    
    if (req.user.role !== "admin" && task.user_id !== req.user.id) {
      return res.status(403).json({
        status: "error",
        message: "You do not have permission to view this task.",
      });
    }

    res.json({ status: "success", data: { task } });
  } catch (err) {
    next(err);
  }
};


const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority } = req.body;

    const { rows } = await query(
      `INSERT INTO tasks (title, description, status, priority, user_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [title, description || null, status, priority, req.user.id]
    );

    res.status(201).json({
      status: "success",
      message: "Task created.",
      data: { task: rows[0] },
    });
  } catch (err) {
    next(err);
  }
};


const updateTask = async (req, res, next) => {
  try {
    const { rows: existing } = await query(
      "SELECT * FROM tasks WHERE id = $1",
      [req.params.id]
    );

    if (!existing.length) {
      return res.status(404).json({ status: "error", message: "Task not found." });
    }

    const task = existing[0];

    if (req.user.role !== "admin" && task.user_id !== req.user.id) {
      return res.status(403).json({
        status: "error",
        message: "You do not have permission to update this task.",
      });
    }

    const updates = [];
    const values = [];
    let idx = 1;

    const fields = ["title", "description", "status", "priority"];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = $${idx++}`);
        values.push(req.body[field]);
      }
    }

    if (!updates.length) {
      return res.status(400).json({
        status: "error",
        message: "No fields to update.",
      });
    }

    values.push(req.params.id);
    const { rows } = await query(
      `UPDATE tasks SET ${updates.join(", ")}, updated_at = NOW()
       WHERE id = $${idx}
       RETURNING *`,
      values
    );

    res.json({
      status: "success",
      message: "Task updated.",
      data: { task: rows[0] },
    });
  } catch (err) {
    next(err);
  }
};


const deleteTask = async (req, res, next) => {
  try {
    const { rows } = await query(
      "SELECT user_id FROM tasks WHERE id = $1",
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({ status: "error", message: "Task not found." });
    }

    if (req.user.role !== "admin" && rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        status: "error",
        message: "You do not have permission to delete this task.",
      });
    }

    await query("DELETE FROM tasks WHERE id = $1", [req.params.id]);

    res.json({ status: "success", message: "Task deleted." });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask };
