import Todo from "../models/todomodel.js";

export const getTodos = async (req, res) => {
  try {
    const response = await Todo.findAll({
      order: [
        ["completed", "ASC"],
        ["createdAt", "DESC"],
      ],
    });
    res.status(200).json(response);
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ msg: error.message });
  }
};

export const getTodoById = async (req, res) => {
  try {
    const response = await Todo.findOne({
      where: {
        id: req.params.id,
      },
    });
    if (!response) {
      return res.status(404).json({ msg: "Todo not found" });
    }
    res.status(200).json(response);
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ msg: error.message });
  }
};

export const createTodo = async (req, res) => {
  try {
    const { title, description, completed, priority, category, dueDate } =
      req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ msg: "Title is required" });
    }
    const response = await Todo.create({
      title: title.trim(),
      description: description?.trim() || null,
      completed: Boolean(completed),
      priority: priority || "medium",
      category: category || "Personal",
      dueDate: dueDate || null,
    });
    res.status(201).json(response);
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ msg: error.message });
  }
};

export const updateTodo = async (req, res) => {
  try {
    const todo = await Todo.findOne({
      where: {
        id: req.params.id,
      },
    });
    if (!todo) {
      return res.status(404).json({ msg: "Todo not found" });
    }

    const updates = {};
    if (req.body.title !== undefined) {
      if (!String(req.body.title).trim()) {
        return res.status(400).json({ msg: "Title cannot be empty" });
      }
      updates.title = String(req.body.title).trim();
    }
    if (req.body.description !== undefined) {
      updates.description = req.body.description?.trim() || null;
    }
    if (req.body.completed !== undefined) {
      updates.completed = Boolean(req.body.completed);
    }
    if (req.body.priority !== undefined) {
      updates.priority = req.body.priority;
    }
    if (req.body.category !== undefined) {
      updates.category = req.body.category;
    }
    if (req.body.dueDate !== undefined) {
      updates.dueDate = req.body.dueDate || null;
    }

    await todo.update(updates);
    res.status(200).json(todo);
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ msg: error.message });
  }
};

export const deleteTodo = async (req, res) => {
  try {
    const deleted = await Todo.destroy({
      where: {
        id: req.params.id,
      },
    });
    if (!deleted) {
      return res.status(404).json({ msg: "Todo not found" });
    }
    res.status(200).json({ msg: "Todo Deleted" });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ msg: error.message });
  }
};

export const clearCompletedTodos = async (req, res) => {
  try {
    await Todo.destroy({
      where: {
        completed: true,
      },
    });
    res.status(200).json({ msg: "Completed Todos Cleared" });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ msg: error.message });
  }
};
