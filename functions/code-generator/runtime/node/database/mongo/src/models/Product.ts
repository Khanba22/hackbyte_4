import mongoose from 'mongoose';

import { ProductI } from '../interfaces/Product';
import Category from './Category';


const ProductSchema: mongoose.Schema<ProductI> = new mongoose.Schema<ProductI>({
    name: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    description: {
        type: String,
        maxLength: 1000,
    },
    categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: Category,
    },
    tags: [
        {
            type: String,
        }
    ],
    specifications: {
        type: {
        color: {
            type: String,
        },
        weight: {
            type: Number,
        },
        dimensions: {
            type: {
                height: {
                    type: Number,
                },
                width: {
                    type: Number,
                },
                depth: {
                    type: Number,
                }
            },
        }
    },
    },
    inStock: {
        type: Boolean,
        default: true,
    }
});

export default mongoose.MongoDBModel('Product', ProductSchema);