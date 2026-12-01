import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  getCart,
  addToCart,
  removeFromCart,
} from '../controllers/cart.controller.js';

const router = express.Router();

router.use(protect);

router.get('/', getCart);
router.post('/add', addToCart);
router.delete('/:listingId', removeFromCart);

export default router;