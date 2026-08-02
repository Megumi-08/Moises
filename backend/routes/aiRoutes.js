import express from 'express';
import { askAiStylist } from '../controllers/aiController.js';

const router = express.Router();

router.post('/', askAiStylist);

export default router;