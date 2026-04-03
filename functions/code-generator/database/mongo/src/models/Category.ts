import mongoose from 'mongoose';
import Category from './Category';

interface CategoryI {
    name: string;// name: String // required // unique
    description: string;// description: String
    parentCategory: mongoose.Schema.Types.ObjectId;// parentCategory: reference
    subcategories: [mongoose.Schema.Types.ObjectId];// subcategories: reference
    attributes: [{
        name: {
            type: string,
            required: true,
        },
        values: {
            type: string,
        }
    }];// attributes: Object
    isActive: boolean;// isActive: Boolean // default: true
}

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

export default mongoose.model('Category', CategorySchema);