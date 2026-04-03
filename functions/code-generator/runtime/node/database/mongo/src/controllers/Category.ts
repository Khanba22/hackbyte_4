
import { Request, Response } from 'express';
import Category from '../models/Category';
import mongoose from 'mongoose';

const validateRequestBody = (body: Request['body']) => {
  const errors: Record<string, string> = {};
  let isValid = true;
  const requiredFields = [
    "name",
  ];
  requiredFields.forEach((field) => {
    if (!body[field]) {
      errors[field] = `${field} is required`;
      isValid = false;
    }
  });

  const valueToTypeMap = [
    { field: "name", type: "string", isArray: false },
    { field: "description", type: "string", isArray: false },
    { field: "parentCategory", type: "mongoose.Schema.Types.ObjectId", isArray: false },
    { field: "subcategories", type: "mongoose.Schema.Types.ObjectId", isArray: true },
    { field: "attributes", type: "object", isArray: true },
    { field: "isActive", type: "boolean", isArray: false },
  ];

  valueToTypeMap.forEach(({ field, type, isArray }) => {
    if (type === "mongoose.Schema.Types.ObjectId") {
      if (body[field] && !mongoose.Types.ObjectId.isValid(body[field])) {
        errors[field] = `${field} must be a valid ObjectId`;
        isValid = false;
      }
    } else if (body[field]) {
      if (isArray) {
        if (!Array.isArray(body[field])) {
          errors[field] = `${field} must be an array`;
          isValid = false;
        }
      } else if (typeof body[field] !== type) {
        errors[field] = `${field} must be a ${type}`;
        isValid = false;
      }
    }
  });

  return { isValid, errors };
};



// CREATE
export const createCategory = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const newCategory = new Category(req.body);
    const savedCategory = await newCategory.save();
    res.status(201).json(savedCategory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// READ (GET BY ID)
export const getCategory = async (req: Request, res: Response) => {
  try {
    const item = await Category.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Category not found' });
    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE
export const updateCategory = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const updated = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Category not found' });
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE
export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Category not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// LIST (GET ALL)
export const getAllCategory = async (_req: Request, res: Response) => {
  try {
    const items = await Category.find();
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
