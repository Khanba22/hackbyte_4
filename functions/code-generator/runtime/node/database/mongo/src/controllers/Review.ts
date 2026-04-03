
import { Request, Response } from 'express';
import Review from '../models/Review';
import mongoose from 'mongoose';

const validateRequestBody = (body: Request['body']) => {
  const errors: Record<string, string> = {};
  let isValid = true;
  const requiredFields = [
    "user",
    "product",
    "rating",
    "title",
    "comment",
  ];
  requiredFields.forEach((field) => {
    if (!body[field]) {
      errors[field] = `${field} is required`;
      isValid = false;
    }
  });

  const valueToTypeMap = [
    { field: "user", type: "mongoose.Schema.Types.ObjectId", isArray: false },
    { field: "product", type: "mongoose.Schema.Types.ObjectId", isArray: false },
    { field: "rating", type: "number", isArray: false },
    { field: "title", type: "string", isArray: false },
    { field: "comment", type: "string", isArray: false },
    { field: "images", type: "string", isArray: true },
    { field: "helpfulVotes", type: "number", isArray: false },
    { field: "verified", type: "boolean", isArray: false },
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
export const createReview = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const newReview = new Review(req.body);
    const savedReview = await newReview.save();
    res.status(201).json(savedReview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// READ (GET BY ID)
export const getReview = async (req: Request, res: Response) => {
  try {
    const item = await Review.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Review not found' });
    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE
export const updateReview = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const updated = await Review.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Review not found' });
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE
export const deleteReview = async (req: Request, res: Response) => {
  try {
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Review not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// LIST (GET ALL)
export const getAllReview = async (_req: Request, res: Response) => {
  try {
    const items = await Review.find();
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
