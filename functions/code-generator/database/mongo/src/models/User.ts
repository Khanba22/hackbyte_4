import mongoose from 'mongoose';


interface UserI {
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
            required: true,
        },
        zipCode: {
            type: string,
        },
        country: {
            type: string,
            required: true,
            default: 'USA',
        }
    };// address: Object
}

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

export default mongoose.model('User', UserSchema);