
import { Request, Response } from 'express';
import User from '../models/User';
import mongoose from 'mongoose';

const validateRequestBody = (body: Request['body']) => {
  const errors: Record<string, string> = {};
  let isValid = true;
  const requiredFields = [
    "name",
    "email",
    "age",
  ];
  requiredFields.forEach((field) => {
    if (!body[field]) {
      errors[field] = `${field} is required`;
      isValid = false;
    }
  });

  const valueToTypeMap = [
    { field: "name", type: "string", isArray: false },
    { field: "email", type: "string", isArray: false },
    { field: "age", type: "number", isArray: false },
    { field: "tags", type: "string", isArray: true },
    { field: "scores", type: "number", isArray: true },
    { field: "status", type: "string", isArray: false },
    { field: "address", type: "object", isArray: false },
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
export const createUser = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const newUser = new User(req.body);
    const savedUser = await newUser.save();
    res.status(201).json(savedUser);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// READ (GET BY ID)
export const getUser = async (req: Request, res: Response) => {
  try {
    const item = await User.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'User not found' });
    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE
export const updateUser = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const updated = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'User not found' });
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'User not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// LIST (GET ALL)
export const getAllUser = async (_req: Request, res: Response) => {
  try {
    const items = await User.find();
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
