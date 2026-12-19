import express from 'express';
import { getFeedCustomize } from '../controllers/feedController.js';

const router = express.Router();

router.get('/', getFeedCustomize);

export default router;
