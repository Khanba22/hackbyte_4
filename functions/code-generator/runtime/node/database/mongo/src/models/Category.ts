import mongoose from 'mongoose';

import { CategoryI } from '../interfaces/Category';
import Category from './Category';


const CategorySchema: mongoose.Schema<CategoryI> = new mongoose.Schema<CategoryI>({
    name: {
        type: String,
        required: true,
        unique: true,
    },
    description: {
        type: String,
    },
    parentCategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: Category,
    },
    subcategories: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: Category,
        }
    ],
    attributes: [
        {
            type: {
            name: {
                type: String,
                required: true,
            },
            values: {
                type: String,
            }
        },
        }
    ],
    isActive: {
        type: Boolean,
        default: true,
    }
});

export default mongoose.MongoDBModel('Category', CategorySchema);