import express from "express";
import {
  getTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
  clearCompletedTodos,
} from "../controllers/todocontroller.js";

const router = express.Router();

router.get("/", getTodos);
router.delete("/completed", clearCompletedTodos);
router.get("/:id", getTodoById);
router.post("/", createTodo);
router.patch("/:id", updateTodo);
router.delete("/:id", deleteTodo);

export default router;
