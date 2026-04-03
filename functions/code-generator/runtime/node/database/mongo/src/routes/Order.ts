import express from 'express';
const router = express.Router();
import {createOrder, getOrder, updateOrder, deleteOrder, getAllOrder} from '../controllers/Order';

// Create
router.post('/', createOrder);
// Read
router.get('/:id', getOrder);
router.get('/', getAllOrder);
// Update
router.put('/:id', updateOrder);
// Delete
router.delete('/:id', deleteOrder);
export default router;
    