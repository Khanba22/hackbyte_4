
import { Request, Response } from 'express';
import Order from '../models/Order';
import mongoose from 'mongoose';

const validateRequestBody = (body: Request['body']) => {
  const errors: Record<string, string> = {};
  let isValid = true;
  const requiredFields = [
    "orderNumber",
    "user",
    "products",
    "total",
    "shippingAddress",
    "paymentMethod",
  ];
  requiredFields.forEach((field) => {
    if (!body[field]) {
      errors[field] = `${field} is required`;
      isValid = false;
    }
  });

  const valueToTypeMap = [
    { field: "orderNumber", type: "string", isArray: false },
    { field: "user", type: "mongoose.Schema.Types.ObjectId", isArray: false },
    { field: "products", type: "mongoose.Schema.Types.ObjectId", isArray: true },
    { field: "orderItems", type: "object", isArray: true },
    { field: "total", type: "number", isArray: false },
    { field: "status", type: "string", isArray: false },
    { field: "shippingAddress", type: "object", isArray: false },
    { field: "paymentMethod", type: "string", isArray: false },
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
export const createOrder = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const newOrder = new Order(req.body);
    const savedOrder = await newOrder.save();
    res.status(201).json(savedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// READ (GET BY ID)
export const getOrder = async (req: Request, res: Response) => {
  try {
    const item = await Order.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Order not found' });
    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE
export const updateOrder = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const updated = await Order.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Order not found' });
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE
export const deleteOrder = async (req: Request, res: Response) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Order not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// LIST (GET ALL)
export const getAllOrder = async (_req: Request, res: Response) => {
  try {
    const items = await Order.find();
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
