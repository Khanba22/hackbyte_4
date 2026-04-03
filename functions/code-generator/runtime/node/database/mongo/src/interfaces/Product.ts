import mongoose from "mongoose";
export interface ProductI {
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
