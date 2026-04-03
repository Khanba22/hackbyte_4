import mongoose from 'mongoose';
import User from './User';
import Product from './Product';

interface OrderI {
    orderNumber: string;// orderNumber: String // required // unique
    user: mongoose.Schema.Types.ObjectId;// user: reference // required
    products: [mongoose.Schema.Types.ObjectId];// products: reference // required
    orderItems: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
        },
        quantity: {
            type: number,
            required: true,
            min: 1,
        },
        price: {
            type: number,
            required: true,
        }
    }];// orderItems: Object
    total: number;// total: Number // required
    status: string;// status: String // enum: ["pending","processing","shipped","delivered","cancelled"] // default: pending
    shippingAddress: {
        street: {
            type: string,
            required: true,
        },
        city: {
            type: string,
            required: true,
        },
        state: {
            type: string,
            required: true,
        },
        zipCode: {
            type: string,
            required: true,
        },
        country: {
            type: string,
            required: true,
        }
    };// shippingAddress: Object // required
    paymentMethod: string;// paymentMethod: String // required // enum: ["credit_card","paypal","bank_transfer"]
}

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

export default mongoose.model('Order', OrderSchema);