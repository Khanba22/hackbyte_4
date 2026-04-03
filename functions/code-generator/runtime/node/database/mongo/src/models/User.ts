import mongoose from 'mongoose';

import { UserI } from '../interfaces/User';



const UserSchema: mongoose.Schema<UserI> = new mongoose.Schema<UserI>({
    name: {
        type: String,
        required: true,
        unique: true,
        minLength: 2,
        maxLength: 50,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        match: /^\S+@\S+\.\S+$/,
    },
    age: {
        type: Number,
        required: true,
        min: 18,
        max: 120,
    },
    tags: [
        {
            type: String,
        }
    ],
    scores: [
        {
            type: Number,
        }
    ],
    status: {
        type: String,
        enum: ["active","inactive","suspended"],
        default: 'active',
    },
    address: {
        type: {
        street: {
            type: String,
        },
        city: {
            type: String,
            required: true,
        },
        zipCode: {
            type: String,
        },
        country: {
            type: String,
            required: true,
            default: 'USA',
        }
    },
    }
});

export default mongoose.MongoDBModel('User', UserSchema);