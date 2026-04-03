import express from 'express';
const router = express.Router();
import {createCategory, getCategory, updateCategory, deleteCategory, getAllCategory} from '../controllers/Category';

// Create
router.post('/', createCategory);
// Read
router.get('/:id', getCategory);
router.get('/', getAllCategory);
// Update
router.put('/:id', updateCategory);
// Delete
router.delete('/:id', deleteCategory);
export default router;
    