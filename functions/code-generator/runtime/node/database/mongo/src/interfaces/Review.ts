import mongoose from "mongoose";
export interface ReviewI {
    user: mongoose.Schema.Types.ObjectId;// user: reference // required
    product: mongoose.Schema.Types.ObjectId;// product: reference // required
    rating: number;// rating: Number // required // min: 1 // max: 5
    title: string;// title: String // required
    comment: string;// comment: String // required
    images: [string];// images: String
    helpfulVotes: number;// helpfulVotes: Number // default: 0
    verified: boolean;// verified: Boolean // default: false
}
