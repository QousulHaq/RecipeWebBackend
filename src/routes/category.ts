import e from "express";
import { and, eq } from "drizzle-orm";

import { db } from "../drizzle/database.js";
import { FoodCategoryTable, CategroyTable, FoodTable } from "../drizzle/schema.js";

import type { Router, Request, Response } from "express";
import type { CategoryRecipeReqTypes } from "../types/request.js";

export const router: Router = e.Router();

router.get("/", async (req: Request, res: Response) => {
    try {
        const categories = await db.query.CategroyTable.findMany()
        res.status(200).send({ data: categories })
    } catch (error) {
        res.status(500).send({ message: "Error has been occured : ", error })
    }
})

router.put("/edit/:categoryId", async (req: Request, res: Response) => {
    const categoryId = req.params.categoryId ?? "";
    const { category } = req.body
    try {
        await db.update(CategroyTable).set({
            category
        }).where(eq(CategroyTable.id, categoryId)).returning();
        const categoryUpdated = await db.query.CategroyTable.findMany()
        res.status(200).send({ message: "Category has been edited", data: categoryUpdated })
    } catch (e) {
        res.status(500).send({ message: "Error has been occured : ", e })
    }
})

router.delete("/delete/:categoryId", async (req: Request, res: Response) => {
    const categoryId = req.params.categoryId ?? "";
    try {
        await db.delete(CategroyTable).where(eq(CategroyTable.id, categoryId))
        const categoryUpdated = await db.query.CategroyTable.findMany()
        res.status(200).send({ message: "Category has been deleted" })
    } catch (error) {
        res.status(500).send({ message: "Error has been occured : ", e })
    }
})
