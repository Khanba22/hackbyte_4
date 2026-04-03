import mongoose from "mongoose";
export interface CategoryI {
    name: string;// name: String // required // unique
    description: string;// description: String
    parentCategory: mongoose.Schema.Types.ObjectId;// parentCategory: reference
    subcategories: [mongoose.Schema.Types.ObjectId];// subcategories: reference
    attributes: [{
        name: {
            type: string,
        },
        values: {
            type: string,
        }
    }];// attributes: Object
    isActive: boolean;// isActive: Boolean // default: true
}
