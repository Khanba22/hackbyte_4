import mongoose from 'mongoose';

import { OrderI } from '../interfaces/Order';
import User from './User';
import Product from './Product';


const OrderSchema: mongoose.Schema<OrderI> = new mongoose.Schema<OrderI>({
    orderNumber: {
        type: String,
        required: true,
        unique: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: User,
        required: true,
    },
    products: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: Product,
            required: true,
        }
    ],
    orderItems: [
        {
            type: {
            product: {
                type: mongoose.Schema.Types.ObjectId,
            },
            quantity: {
                type: Number,
                required: true,
                min: 1,
            },
            price: {
                type: Number,
                required: true,
            }
        },
        }
    ],
    total: {
        type: Number,
        required: true,
    },
    status: {
        type: String,
        enum: ["pending","processing","shipped","delivered","cancelled"],
        default: 'pending',
    },
    shippingAddress: {
        type: {
        street: {
            type: String,
            required: true,
        },
        city: {
            type: String,
            required: true,
        },
        state: {
            type: String,
            required: true,
        },
        zipCode: {
            type: String,
            required: true,
        },
        country: {
            type: String,
            required: true,
        }
    },
        required: true,
    },
    paymentMethod: {
        type: String,
        required: true,
        enum: ["credit_card","paypal","bank_transfer"],
    }
});

export default mongoose.MongoDBModel('Order', OrderSchema);