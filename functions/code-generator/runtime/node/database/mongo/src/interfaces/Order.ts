import mongoose from "mongoose";
export interface OrderI {
    orderNumber: string;// orderNumber: String // required // unique
    user: mongoose.Schema.Types.ObjectId;// user: reference // required
    products: [mongoose.Schema.Types.ObjectId];// products: reference // required
    orderItems: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
        },
        quantity: {
            type: number,
        },
        price: {
            type: number,
        }
    }];// orderItems: Object
    total: number;// total: Number // required
    status: string;// status: String // enum: ["pending","processing","shipped","delivered","cancelled"] // default: pending
    shippingAddress: {
        street: {
            type: string,
        },
        city: {
            type: string,
        },
        state: {
            type: string,
        },
        zipCode: {
            type: string,
        },
        country: {
            type: string,
        }
    };// shippingAddress: Object // required
    paymentMethod: string;// paymentMethod: String // required // enum: ["credit_card","paypal","bank_transfer"]
}
