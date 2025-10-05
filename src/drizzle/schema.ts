import { relations } from "drizzle-orm";
import { integer, pgEnum, pgTable, uuid, varchar, boolean, primaryKey } from "drizzle-orm/pg-core";

export const UserRole = pgEnum("role", ["FAMILY MEMBER", "HOUSEHOLD"])
export const IngredientUnit = pgEnum("unit", ["mg", "g", "kg", "ons", "ml", "l", "sdt", "sdm", "cup", "gelas", "butir", "buah", "siung", "batang", "lembar", "ruas",])

export const UserTable = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: varchar("username", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  role: UserRole("role").default("FAMILY MEMBER").notNull()
});

export const FoodTable = pgTable("food", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  image_path: varchar("image_path", { length: 255 }),
  description: varchar("description", { length: 255 }).notNull(),
  is_requested: boolean("is_requested").default(false).notNull(),
})

export const FoodPartTable = pgTable("foodPart", {
  id: uuid("id").primaryKey().defaultRandom(),
  foodId: uuid("foodId").references(() => FoodTable.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  image_path: varchar("image_path", { length: 255 }),
})

export const StepTable = pgTable("step", {
  id: uuid("id").primaryKey().defaultRandom(),
  partFoodId: uuid("partFoodId").references(() => FoodPartTable.id, { onDelete: "cascade" }).notNull(),
  step: varchar("step", { length: 255 }).notNull(),
  image_path: varchar("image_path", { length: 255 }),
})

export const CategroyTable = pgTable("category", {
  id: uuid("id").primaryKey().defaultRandom(),
  category: varchar("category", { length: 255 }).notNull(),
})

export const IngredientTable = pgTable("ingredient", {
  id: uuid("id").primaryKey().defaultRandom(),
  foodId: uuid("foodId").references(() => FoodTable.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  value: integer("value").notNull(),
  unit: IngredientUnit("unit").notNull(),
})

export const FamilyRoomTable = pgTable("familyRoom", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  code: varchar("code", { length: 6 }).notNull().unique(),
})

export const UserPreferenceTable = pgTable("userPreference", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("userId").references(() => UserTable.id, { onDelete: "cascade" }).notNull(),
  selected_room: uuid("selected_room").references(() => FamilyRoomTable.id, { onDelete: "cascade" }),
})

// MANY TO MANY TABLE ====>

export const UserRoomTable = pgTable("userRoom", {
  userId: uuid("userId").references(() => UserTable.id, { onDelete: "cascade" }).notNull(),
  roomId: uuid("roomId").references(() => FamilyRoomTable.id, { onDelete: "cascade" }).notNull(),
}, (table) => {
  return {
    pk: primaryKey({ columns: [table.userId, table.roomId] })
  }
})

export const RoomFoodTable = pgTable("roomFood", {
  roomId: uuid("roomId").references(() => FamilyRoomTable.id, { onDelete: "cascade" }).notNull(),
  foodId: uuid("foodId").references(() => FoodTable.id, { onDelete: "cascade" }).notNull(),
}, (table) => {
  return {
    pk: primaryKey({ columns: [table.roomId, table.foodId] })
  }
})

export const FoodCategoryTable = pgTable("foodCategory", {
  foodId: uuid("foodId").references(() => FoodTable.id, { onDelete: "cascade" }).notNull(),
  categoryId: uuid("categoryId").references(() => CategroyTable.id, { onDelete: "cascade" }).notNull(),
})

// RELATIONS ====>

export const UserTableRelations = relations(UserTable, ({ one, many }) => {
  return {
    selected_room: one(UserPreferenceTable),
    family_room: many(UserRoomTable)
  }
})

export const UserPreferenceTableRelations = relations(UserPreferenceTable, ({ one, many }) => {
  return {
    user: one(UserTable, {
      fields: [UserPreferenceTable.userId],
      references: [UserTable.id]
    }),
  }
})

export const FamilyRoomTableRelations = relations(FamilyRoomTable, ({ one, many }) => {
  return {
    users: many(UserRoomTable),
    foods: many(RoomFoodTable)
  }
})

export const UserRoomTableRelations = relations(UserRoomTable, ({ one, many }) => {
  return {
    user: one(UserTable, {
      fields: [UserRoomTable.userId],
      references: [UserTable.id]
    }),
    room: one(FamilyRoomTable, {
      fields: [UserRoomTable.roomId],
      references: [FamilyRoomTable.id]
    })
  }
})

export const FoodTableRelations = relations(FoodTable, ({ one, many }) => {
  return {
    ingredients: many(IngredientTable),
    categories: many(FoodCategoryTable),
    part_foods: many(FoodPartTable),
    rooms: many(RoomFoodTable)
  }
})

export const RoomFoodTableRelations = relations(RoomFoodTable, ({ one, many }) => {
  return {
    food: one(FoodTable, {
      fields: [RoomFoodTable.foodId],
      references: [FoodTable.id]
    }),
    room: one(FamilyRoomTable, {
      fields: [RoomFoodTable.roomId],
      references: [FamilyRoomTable.id]
    })
  }
})

export const IngredientTableRelations = relations(IngredientTable, ({ one, many }) => {
  return {
    food: one(FoodTable, {
      fields: [IngredientTable.foodId],
      references: [FoodTable.id]
    })
  }
})

export const FoodPartTableRelations = relations(FoodPartTable, ({ one, many }) => {
  return {
    food: one(FoodTable, {
      fields: [FoodPartTable.foodId],
      references: [FoodTable.id]
    }),
    steps: many(StepTable)
  }
})

export const CategoryTableRelations = relations(IngredientTable, ({ one, many }) => {
  return {
    food: many(FoodCategoryTable)
  }
})

export const FoodCategoryTableRelations = relations(FoodCategoryTable, ({ one, many }) => {
  return {
    food: one(FoodTable, {
      fields: [FoodCategoryTable.foodId],
      references: [FoodTable.id]
    }),
    category: one(CategroyTable, {
      fields: [FoodCategoryTable.categoryId],
      references: [CategroyTable.id]
    })
  }
})

export const StepTableRelations = relations(StepTable, ({ one, many }) => {
  return {
    part_food: one(FoodPartTable, {
      fields: [StepTable.partFoodId],
      references: [FoodPartTable.id]
    })
  }
})