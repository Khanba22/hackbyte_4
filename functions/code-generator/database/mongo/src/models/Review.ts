import mongoose from 'mongoose';
import User from './User';
import Product from './Product';

interface ReviewI {
    user: mongoose.Schema.Types.ObjectId;// user: reference // required
    product: mongoose.Schema.Types.ObjectId;// product: reference // required
    rating: number;// rating: Number // required // min: 1 // max: 5
    title: string;// title: String // required
    comment: string;// comment: String // required
    images: [string];// images: String
    helpfulVotes: number;// helpfulVotes: Number // default: 0
    verified: boolean;// verified: Boolean // default: false
}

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

export default mongoose.model('Review', ReviewSchema);