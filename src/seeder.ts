import { db } from "./drizzle/database.js";
import { UserPreferenceTable, UserTable, FamilyRoomTable, FoodTable, IngredientTable, CategroyTable, FoodPartTable, StepTable, FoodCategoryTable, RoomFoodTable, UserRole, UserRoomTable } from "./drizzle/schema.js";
import { foodData, foodData2 } from "./data/dummy-food.js";
import { customAlphabet } from "nanoid";
import type { UnitIngredientType } from "./types/recipe.js";

const main = async () => {

    await db.delete(UserPreferenceTable)
    await db.delete(UserTable)
    await db.delete(FamilyRoomTable)
    await db.delete(FoodTable)
    await db.delete(IngredientTable)
    await db.delete(CategroyTable)
    await db.delete(FoodPartTable)
    await db.delete(StepTable)

    await db.delete(UserRoomTable)
    await db.delete(RoomFoodTable)
    await db.delete(FoodCategoryTable)

    try {
        console.log("seeding...")

        const user = await db.insert(UserTable).values([{
            username: "umik",
            email: "umik@gmail.com",
            role: "HOUSEHOLD"
        }, {
            username: "bu gilang",
            email: "tigaajamik@gmail.com",
            role: "FAMILY MEMBER"
        }, {
            username: "adam",
            email: "saifurrahman@gmail.com",
            role: "FAMILY MEMBER"
        }]).returning()

        const [member1, member2, member3] = user


        if (!member1?.id) {
            throw new Error("member1.id is undefined");
        }
        if (!member2?.id) {
            throw new Error("member2.id is undefined");
        }
        if (!member3?.id) {
            throw new Error("member3.id is undefined");
        }

        const familyRoom = await db.insert(FamilyRoomTable).values([{
            name: "The Judanians",
            code: customAlphabet("1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ", 6)()
        }, {
            name: "Munnawarah",
            code: customAlphabet("1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ", 6)()
        }]).returning()

        const [room1, room2] = familyRoom

        if (!room1?.id) {
            throw new Error("room1.id is undefined");
        }

        if (!room2?.id) {
            throw new Error("room2.id is undefined");
        }

        const [food] = await db.insert(FoodTable).values({
            name: foodData.name,
            description: foodData.description
        }).returning()

        const [food2] = await db.insert(FoodTable).values({
            name: foodData2.name,
            description: foodData2.description
        }).returning()

        if (!food) {
            throw new Error("Food insertion failed, no food returned.");
        }

        if (!food2) {
            throw new Error("Food2 insertion failed, no food2 returned.");
        }

        const foodPart = await db.insert(FoodPartTable).values(
            foodData.foodPartData.map((part) => ({
                name: part.name,
                foodId: food.id
            }))
        ).returning()

        const foodPart2 = await db.insert(FoodPartTable).values(
            foodData2.foodPartData.map((part) => ({
                name: part.name,
                foodId: food2.id
            }))
        ).returning()

        if (!foodPart) {
            throw new Error("Food insertion failed, no food returned.");
        }

        if (!foodPart2) {
            throw new Error("Food insertion failed, no food returned.");
        }

        foodPart.map(async (part, index) => {
            await db.insert(StepTable).values(
                foodData.foodPartData[index]?.stepData.map((step) => ({
                    partFoodId: part.id,
                    step: step.step
                })) ?? []
            )
        })
        foodPart2.map(async (part, index) => {
            await db.insert(StepTable).values(
                foodData2.foodPartData[index]?.stepData.map((step) => ({
                    partFoodId: part.id,
                    step: step.step
                })) ?? []
            )
        })

        const ingredient = await db.insert(IngredientTable).values(
            foodData.ingredientData
                .map((value) => ({
                    ...value,
                    foodId: food.id,
                    unit: value.unit as UnitIngredientType
                })) ?? []
        ).returning()

        const ingredient2 = await db.insert(IngredientTable).values(
            foodData2.ingredientData
                .map((value) => ({
                    ...value,
                    foodId: food2.id,
                    unit: value.unit as UnitIngredientType
                })) ?? []
        ).returning()

        const category = await db.insert(CategroyTable).values(
            foodData.categoryData
        ).returning()

        const category2 = await db.insert(CategroyTable).values(
            foodData2.categoryData
        ).returning()

        if (!category) {
            throw new Error("no Category");
        }

        if (!category2) {
            throw new Error("no Category");
        }

        const foodCategory = await db.insert(FoodCategoryTable).values(
            category.map((value) => ({
                foodId: food.id,
                categoryId: value.id
            }))
        ).returning()

        const foodCategory2 = await db.insert(FoodCategoryTable).values(
            category2.map((value) => ({
                foodId: food2.id,
                categoryId: value.id
            }))
        ).returning()

        const roomFood = await db.insert(RoomFoodTable).values({
            roomId: room1.id,
            foodId: food.id
        }).returning()
        const roomFood2 = await db.insert(RoomFoodTable).values({
            roomId: room2.id,
            foodId: food2.id
        }).returning()

        const userRoom1 = await db.insert(UserRoomTable).values({
            userId: member1.id,
            roomId: room1.id
        }).returning()
        const userRoom2 = await db.insert(UserRoomTable).values({
            userId: member1.id,
            roomId: room2.id
        }).returning()
        const userRoom3 = await db.insert(UserRoomTable).values({
            userId: member2.id,
            roomId: room2.id
        }).returning()
        const userRoom4 = await db.insert(UserRoomTable).values({
            userId: member3.id,
            roomId: room1.id
        }).returning()

        await db.insert(UserPreferenceTable).values({
            userId: member1.id,
            selected_room: room1.id
        }).returning()
        await db.insert(UserPreferenceTable).values({
            userId: member2.id,
            selected_room: room2.id
        }).returning()
        await db.insert(UserPreferenceTable).values({
            userId: member3.id,
            selected_room: room1.id
        }).returning()
    } catch (error) {
        console.log(error)
    }
    console.log("database seeded 🤝")
}

main();