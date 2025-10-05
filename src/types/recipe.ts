export type FoodPartType = {
    name: string;
    stepData?: FoodStepType[]
};

export type FoodStepType = {
    step: string;
    id?: string;
};

export type IngredientType = {
    name: string;
    value: number;
    unit: string;
};

export type CategoryFoodType = {
    categoryId: string,
    foodId: string,
    category?: CategoryType
};

export type CategoryType = {
    id?: string,
    category: string
};


const allowedUnits = [
    "butir", "siung", "buah", "sdt", "mg", "g", "kg", "ons",
    "ml", "l", "sdm", "cup", "gelas", "batang", "lembar", "ruas"
] as const;

export type UnitIngredientType = typeof allowedUnits[number];
