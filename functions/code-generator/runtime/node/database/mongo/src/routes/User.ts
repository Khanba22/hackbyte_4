import express from 'express';
const router = express.Router();
import {createUser, getUser, updateUser, deleteUser, getAllUser} from '../controllers/User';

// Create
router.post('/', createUser);
// Read
router.get('/:id', getUser);
router.get('/', getAllUser);
// Update
router.put('/:id', updateUser);
// Delete
router.delete('/:id', deleteUser);
export default router;
    