import express from 'express';
import {
  chatWithAICareerAdvisor,
  getUserChatSessions,
  createNewChatSession,
  getChatSessionById,
  deleteChatSession,
} from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/chat', chatWithAICareerAdvisor);
router.get('/sessions', getUserChatSessions);
router.post('/sessions', createNewChatSession);
router.get('/sessions/:id', getChatSessionById);
router.delete('/sessions/:id', deleteChatSession);

export default router;
