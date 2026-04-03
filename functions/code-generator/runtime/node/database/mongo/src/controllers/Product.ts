
import { Request, Response } from 'express';
import Product from '../models/Product';
import mongoose from 'mongoose';

const validateRequestBody = (body: Request['body']) => {
  const errors: Record<string, string> = {};
  let isValid = true;
  const requiredFields = [
    "name",
    "price",
  ];
  requiredFields.forEach((field) => {
    if (!body[field]) {
      errors[field] = `${field} is required`;
      isValid = false;
    }
  });

  const valueToTypeMap = [
    { field: "name", type: "string", isArray: false },
    { field: "price", type: "number", isArray: false },
    { field: "description", type: "string", isArray: false },
    { field: "categoryId", type: "mongoose.Schema.Types.ObjectId", isArray: false },
    { field: "tags", type: "string", isArray: true },
    { field: "specifications", type: "object", isArray: false },
    { field: "inStock", type: "boolean", isArray: false },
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
export const createProduct = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const newProduct = new Product(req.body);
    const savedProduct = await newProduct.save();
    res.status(201).json(savedProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// READ (GET BY ID)
export const getProduct = async (req: Request, res: Response) => {
  try {
    const item = await Product.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE
export const updateProduct = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE
export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// LIST (GET ALL)
export const getAllProduct = async (_req: Request, res: Response) => {
  try {
    const items = await Product.find();
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
