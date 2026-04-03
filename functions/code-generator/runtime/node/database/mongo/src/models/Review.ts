import mongoose from 'mongoose';

import { ReviewI } from '../interfaces/Review';
import User from './User';
import Product from './Product';


const ReviewSchema: mongoose.Schema<ReviewI> = new mongoose.Schema<ReviewI>({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: User,
        required: true,
    },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: Product,
        required: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    title: {
        type: String,
        required: true,
    },
    comment: {
        type: String,
        required: true,
    },
    images: [
        {
            type: String,
        }
    ],
    helpfulVotes: {
        type: Number,
        default: 0,
    },
    verified: {
        type: Boolean,
        default: false,
    }
});

export default mongoose.MongoDBModel('Review', ReviewSchema);