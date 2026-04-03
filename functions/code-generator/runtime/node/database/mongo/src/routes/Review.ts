import express from 'express';
const router = express.Router();
import {createReview, getReview, updateReview, deleteReview, getAllReview} from '../controllers/Review';

// Create
router.post('/', createReview);
// Read
router.get('/:id', getReview);
router.get('/', getAllReview);
// Update
router.put('/:id', updateReview);
// Delete
router.delete('/:id', deleteReview);
export default router;
    