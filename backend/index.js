import express from "express";
import cors from "cors";
import todoRoute from "./routes/todoroute.js";

const app = express();
app.use(cors());
app.use(express.json());

app.use('/todos', todoRoute);

app.listen(5000, ()=> console.log('Server udah jalan'));