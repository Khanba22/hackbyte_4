import mongoose from "mongoose";
export interface UserI {
    name: string;// name: String // required // unique // minLength: 2 // maxLength: 50
    email: string;// email: String // required // unique // match: /^\S+@\S+\.\S+$/
    age: number;// age: Number // required // min: 18 // max: 120
    tags: [string];// tags: String
    scores: [number];// scores: Number
    status: string;// status: String // enum: ["active","inactive","suspended"] // default: active
    address: {
        street: {
            type: string,
        },
        city: {
            type: string,
        },
        zipCode: {
            type: string,
        },
        country: {
            type: string,
        }
    };// address: Object
}
