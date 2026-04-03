import express from 'express';
const router = express.Router();
import {createProduct, getProduct, updateProduct, deleteProduct, getAllProduct} from '../controllers/Product';

// Create
router.post('/', createProduct);
// Read
router.get('/:id', getProduct);
router.get('/', getAllProduct);
// Update
router.put('/:id', updateProduct);
// Delete
router.delete('/:id', deleteProduct);
export default router;
    