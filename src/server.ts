import 'dotenv/config'
import e from 'express';
import { router as RecipeRoute } from './routes/recipe.js';
import { router as CategoryRoute } from './routes/category.js';

import type { Express, Request, Response } from "express"

const app: Express = e();

app.use(e.json());
app.use(e.urlencoded({ extended: true }));

app.get("/", (req, res) => {
    console.log(req.query.roomId)
    res.send("test")
})
app.use("/recipe", RecipeRoute)
app.use("/category", CategoryRoute)

app.listen(process.env.PORT, () => {
    console.log(`server running in port ${process.env.PORT}`)
})