import e from "express";
import { eq } from "drizzle-orm";

import { db } from "../drizzle/database.js";
import { FoodTable, RoomFoodTable, StepTable, FoodPartTable, IngredientTable, CategroyTable, FoodCategoryTable } from "../drizzle/schema.js";

import type { Router, Request, Response } from "express";
import type { FoodPartType, FoodStepType, IngredientType, UnitIngredientType } from "../types/recipe.js";
import type { CategoryRecipeReqTypes, IngredientReqTypes, StepReqTypes } from "../types/request.js";

export const router: Router = e.Router();

router.get("/:roomId", async (req: Request, res: Response) => {
    try {
        const foodRoom = await db.query.RoomFoodTable.findMany({
            where: eq(RoomFoodTable.roomId, req.params.roomId ?? ""),
            columns: {
                foodId: true
            },
            with: {
                food: {
                    columns: {
                        id: false
                    }
                }
            }
        })
        return res.status(200).send(foodRoom).json();
    } catch (error) {
        res.status(500).send({ message: "Error has been detected", error });
    }
})

router.get("/detail/:foodId", async (req: Request, res: Response) => {
    try {
        const food = await db.query.FoodTable.findMany({
            where: eq(FoodTable.id, req.params.foodId ?? ""),
            with: {
                ingredients: {
                    columns: {
                        foodId: false
                    }
                },
                part_foods: {
                    columns: {
                        foodId: false,
                    }
                },
                categories: {
                    columns: {
                        foodId: true,
                    },
                    with: {
                        category: true
                    }
                }
            }
        })
        return res.status(200).send(food).json();
    } catch (error) {
        res.status(500).send({ message: "Error has been detected", error });
    }
})

router.get("/step/:partFoodId", async (req: Request, res: Response) => {
    try {
        const stepRoom = await db.query.StepTable.findMany({
            where: eq(StepTable.partFoodId, req.params.partFoodId ?? ""),
            columns: {
                partFoodId: false
            }
        })
        return res.status(200).send(stepRoom).json();
    } catch (error) {
        res.status(500).send({ message: "Error has been detected", error });
    }
})

router.post("/:roomId", async (req: Request, res: Response) => {
    try {
        const foodData = req.body
        const roomId = req.params.roomId ?? ""

        const result = await db.transaction(async (tx) => {
            const [food] = await db.insert(FoodTable).values({
                name: foodData.name,
                description: foodData.description
            }).returning()

            if (!food) {
                throw new Error("Food insertion failed, no food returned.");
            }

            const foodPart = await db.insert(FoodPartTable).values(
                foodData.foodPartData.map((part: FoodPartType) => ({
                    name: part.name,
                    foodId: food.id
                }))
            ).returning()

            foodPart.map(async (part, index) => {
                await db.insert(StepTable).values(
                    foodData.foodPartData[index]?.stepData.map((value: FoodStepType) => ({
                        partFoodId: part.id,
                        step: value
                    })) ?? []
                )
            })

            const ingredient = await db.insert(IngredientTable).values(
                foodData.ingredientData
                    .map((value: IngredientType) => ({
                        ...value,
                        foodId: food.id,
                        unit: value.unit as UnitIngredientType
                    })) ?? []
            ).returning()

            const category = await db.insert(CategroyTable).values(
                foodData.categoryData
            ).returning()

            const foodCategory = await db.insert(FoodCategoryTable).values(
                category.map((value) => ({
                    foodId: food.id,
                    categoryId: value.id
                }))
            ).returning()

            const roomFood = await db.insert(RoomFoodTable).values({
                roomId: roomId,
                foodId: food.id
            }).returning()

            return { food, foodPart, ingredient, category, roomFood, foodCategory }
        });

        res.status(201).json({ message: "Food created", data: result });
    } catch (error) {
        res.status(500).send({ message: "Error has been detected", error });
    }
})

router.put("/edit/food/:foodId", async (req: Request, res: Response) => {
    const foodData = req.body;
    const foodId = req.params.foodId ?? "";

    try {
        const result = await db.transaction(async (tx) => {
            const food = await tx.update(FoodTable).set({
                name: foodData.name,
                description: foodData.description,
            }).where(eq(FoodTable.id, foodId)).returning()

            let foodPart: FoodPartType[] = [];

            for (const foodPartRow of foodData.foodPartData) {
                const foodPartResult = await tx.update(FoodPartTable).set({
                    name: foodPartRow.name
                }).where(eq(FoodPartTable.id, foodPartRow.id)).returning();

                foodPartResult.forEach((item) => {
                    foodPart.push(item);
                });
            }

            return { food, foodPart }
        })

        res.status(200).send({ message: "data has been edited", data: result })
    } catch (error) {
        res.status(500).send({ message: "Error has been detected", error });
    }

})

router.put("/edit/step/:foodPartId", async (req: Request, res: Response) => {
    const stepData = req.body;
    const foodPartId = req.params.foodPartId ?? "";
    const allStepId = new Set<string>(req.body.map((value: StepReqTypes) => value.id as string))

    try {
        const result = await db.transaction(async (tx) => {
            const allStepResult = await tx.query.StepTable.findMany({
                where: eq(StepTable.partFoodId, foodPartId),
                columns: {
                    id: true
                },
            })

            const allStepResultId = new Set<string>(allStepResult.map((value) => (value.id)))
            const onlyInRequestStepId = new Set<string>([...allStepId].filter(item => !allStepResultId.has(item)));
            const onlyInResultStepId = [...allStepResultId].filter(item => !allStepId.has(item))

            for (const stepId of allStepId) {
                const stepName = stepData.filter((item: StepReqTypes) => item.id === stepId)[0]
                if (allStepResultId.has(stepId)) {

                    await tx.update(StepTable).set({
                        step: stepName.step
                    }).where(eq(StepTable.id, stepId))

                    console.log("update step")

                }

                if (onlyInRequestStepId.has(stepId)) {

                    await tx.insert(StepTable).values({
                        step: stepName.step,
                        partFoodId: foodPartId
                    })

                    console.log("add new step")

                }
            }

            if (onlyInResultStepId.length !== 0) {
                for (const unusedStepId of onlyInResultStepId) {
                    await tx.delete(StepTable).where(eq(StepTable.id, unusedStepId))
                    console.log("delete unused step")
                }
            }

            const allStepFinalResult = await tx.query.StepTable.findMany({
                where: eq(StepTable.partFoodId, foodPartId)
            })

            return allStepFinalResult
        })

        res.status(200).send({ message: "data has been edited", data: result })
    } catch (error) {
        res.status(500).send({ message: "Error has been detected", error });
    }
})

router.put("/edit/ingredients/:foodId", async (req: Request, res: Response) => {
    const ingredientsData = req.body;
    const foodId = req.params.foodPartId ?? "";
    const allIngredientId = new Set<string>(req.body.map((value: IngredientReqTypes) => value.id as string))

    try {
        const result = await db.transaction(async (tx) => {
            const allIngredientResult = await tx.query.IngredientTable.findMany({
                where: eq(IngredientTable.foodId, foodId),
                columns: {
                    id: true
                }
            })

            const allIngredientResultId = new Set<string>(allIngredientResult.map((value) => (value.id)))
            const onlyInRequestIngredientId = new Set<string>([...allIngredientId].filter(item => !allIngredientResultId.has(item)));
            const onlyInResultIngredientId = [...allIngredientResultId].filter(item => !allIngredientId.has(item))

            for (const ingredientId of allIngredientId) {
                const ingredientName = ingredientsData.filter((item: IngredientReqTypes) => item.id === ingredientId)[0]
                if (allIngredientResultId.has(ingredientId)) {

                    await tx.update(IngredientTable).set({
                        name: ingredientName.name,
                        value: ingredientName.value,
                        unit: ingredientName.unit,
                    }).where(eq(IngredientTable.id, ingredientId))

                    console.log("update ingredient")

                }

                if (onlyInRequestIngredientId.has(ingredientId)) {

                    await tx.insert(IngredientTable).values({
                        name: ingredientName.name,
                        value: ingredientName.value,
                        unit: ingredientName.unit,
                        foodId: foodId,
                    })

                    console.log("add new ingredient")

                }
            }

            if (onlyInResultIngredientId.length !== 0) {
                for (const unusedIngredientId of onlyInResultIngredientId) {
                    await tx.delete(IngredientTable).where(eq(IngredientTable.id, unusedIngredientId))
                    console.log("delete unused ingredient")
                }
            }

            const allIngredientFinal = await tx.query.IngredientTable.findMany({
                where: eq(IngredientTable.foodId, foodId),
                columns: {
                    id: true
                }
            })

            return allIngredientFinal
        })

        res.status(200).send({ message: "data has been edited", data: result })
    } catch (error) {
        res.status(500).send({ message: "Error has been detected", error });
    }
})

router.put("/edit/category/:foodId", async (req: Request, res: Response) => {
    const categoryData = req.body;
    const foodId = req.params.foodId ?? "";
    const newValueFoodCategory = categoryData.map((value: CategoryRecipeReqTypes) => ({
        foodId,
        categoryId: value.id
    }))

    try {
        const result = await db.transaction(async (tx) => {
            const categoryRecipeResult = await tx.query.FoodCategoryTable.findMany({
                where: eq(FoodCategoryTable.foodId, foodId),
                columns: {
                    foodId: false
                },
                with: {
                    category: {
                        columns: {
                            category: true
                        }
                    }
                }
            })

            await tx.delete(FoodCategoryTable).where(eq(FoodCategoryTable.foodId, foodId));
            await tx.insert(FoodCategoryTable).values(newValueFoodCategory)

            const categoryRecipeFinal = await tx.query.FoodCategoryTable.findMany({
                where: eq(FoodCategoryTable.foodId, foodId),
                columns: {
                    foodId: false
                },
                with: {
                    category: {
                        columns: {
                            category: true
                        }
                    }
                }
            })

            return categoryRecipeFinal
        })

        res.status(200).send({ message: "Category Edited", data: result });
    } catch (error) {
        res.status(500).send({ message: "Error has been detected", error });
    }
})

router.delete("/delete/:foodId", async (req: Request, res: Response) => {

    try {
        const foodId = req.params.foodId
        if (foodId) {
            await db.delete(FoodTable).where(eq(FoodTable.id, foodId))
        } else {
            throw new Error("masukkan Id resep makanan")
        }
        res.status(200).send({ message: "Resep berhasil dihapus" })
    } catch (error) {
        res.status(500).send({ message: error })
    }

})