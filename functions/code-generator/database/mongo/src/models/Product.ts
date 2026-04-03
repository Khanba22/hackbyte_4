import mongoose from 'mongoose';
import Category from './Category';

interface ProductI {
    name: string;// name: String // required // unique // index
    price: number;// price: Number // required // min: 0
    description: string;// description: String // maxLength: 1000
    categoryId: mongoose.Schema.Types.ObjectId;// categoryId: reference
    tags: [string];// tags: String
    specifications: {
        color: {
            type: string,
        },
        weight: {
            type: number,
        },
        dimensions: {
            type: {
                height: {
                    type: number,
                },
                width: {
                    type: number,
                },
                depth: {
                    type: number,
                }
            },
        }
    };// specifications: Object
    inStock: boolean;// inStock: Boolean // default: true
}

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

export default mongoose.model('Product', ProductSchema);