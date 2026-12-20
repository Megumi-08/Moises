import express from 'express';
import {
  askAiStylist,
  getAiProviders,
  validateAiProvider,
} from '../controllers/aiController.js';

const router = express.Router();

router.get('/providers', getAiProviders);
router.post('/validate', validateAiProvider);
router.post('/', askAiStylist);

export default router;