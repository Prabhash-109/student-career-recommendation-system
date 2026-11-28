import { getGeminiModel } from '../config/gemini.js';
import Profile from '../models/Profile.js';
import CareerRole from '../models/CareerRole.js';
import Roadmap from '../models/Roadmap.js';
import ChatSession from '../models/ChatSession.js';

/**
 * @desc    Get all chat sessions for the authenticated student
 * @route   GET /api/ai/sessions
 * @access  Private
 */
export const getUserChatSessions = async (req, res, next) => {
  try {
    const sessions = await ChatSession.find({ user: req.user._id, isArchived: false })
      .select('title userRequestCount contextPercentage updatedAt createdAt messages')
      .sort({ updatedAt: -1 });

    // Format list with preview of last message
    const formattedSessions = sessions.map((s) => ({
      _id: s._id,
      title: s.title,
      userRequestCount: s.userRequestCount || 0,
      contextPercentage: Math.min(100, Math.round(((s.userRequestCount || 0) / 50) * 100)),
      totalMessages: s.messages ? s.messages.length : 0,
      lastMessage: s.messages && s.messages.length > 0 ? s.messages[s.messages.length - 1].text : '',
      updatedAt: s.updatedAt,
      createdAt: s.createdAt,
    }));

    return res.status(200).json({
      success: true,
      count: formattedSessions.length,
      sessions: formattedSessions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new chat session
 * @route   POST /api/ai/sessions
 * @access  Private
 */
export const createNewChatSession = async (req, res, next) => {
  try {
    const initialGreeting = {
      sender: 'assistant',
      text: `Hello ${req.user.name.split(' ')[0]}! 👋 I am your **AI Career Copilot**.\n\nI have your live academic profile, skill matrix, and career roadmap loaded.\n\nHow can I help you accelerate your tech career today?`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
      timestamp: new Date(),
    };

    const newSession = await ChatSession.create({
      user: req.user._id,
      title: 'New Career Chat',
      messages: [initialGreeting],
      userRequestCount: 0,
    });

    return res.status(201).json({
      success: true,
      session: {
        _id: newSession._id,
        title: newSession.title,
        userRequestCount: 0,
        contextPercentage: 0,
        messages: newSession.messages,
        createdAt: newSession.createdAt,
        updatedAt: newSession.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single chat session with full messages
 * @route   GET /api/ai/sessions/:id
 * @access  Private
 */
export const getChatSessionById = async (req, res, next) => {
  try {
    const session = await ChatSession.findOne({
      _id: req.params.id,
      user: req.user._id,
      isArchived: false,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found.',
      });
    }

    return res.status(200).json({
      success: true,
      session: {
        _id: session._id,
        title: session.title,
        userRequestCount: session.userRequestCount || 0,
        contextPercentage: Math.min(100, Math.round(((session.userRequestCount || 0) / 50) * 100)),
        messages: session.messages,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a chat session
 * @route   DELETE /api/ai/sessions/:id
 * @access  Private
 */
export const deleteChatSession = async (req, res, next) => {
  try {
    const session = await ChatSession.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Chat session deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Chat with personalized AI Career Assistant & persist conversation
 * @route   POST /api/ai/chat
 * @access  Private
 */
export const chatWithAICareerAdvisor = async (req, res, next) => {
  try {
    const { message, sessionId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a message for the AI career advisor.',
      });
    }

    // 1. Locate or create the active ChatSession
    let session = null;
    if (sessionId) {
      session = await ChatSession.findOne({ _id: sessionId, user: req.user._id });
    }

    if (!session) {
      // Find latest unarchived session or create new
      session = await ChatSession.findOne({ user: req.user._id, isArchived: false }).sort({ updatedAt: -1 });
    }

    if (!session) {
      session = await ChatSession.create({
        user: req.user._id,
        title: message.trim().slice(0, 36) || 'New Career Chat',
        messages: [],
        userRequestCount: 0,
      });
    }

    // 2. Enforce 50 User Requests / 100% Context Window Limit (like ChatGPT)
    const currentCount = session.userRequestCount || 0;
    if (currentCount >= 50) {
      return res.status(400).json({
        success: false,
        limitReached: true,
        userRequestCount: 50,
        contextPercentage: 100,
        message:
          '⚠️ Context window reached 100% (50/50 user requests). To maintain high response accuracy, please start a New Chat to continue!',
      });
    }

    // 3. Add user message to session
    const userMsgObj = {
      sender: 'user',
      text: message.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
      timestamp: new Date(),
    };
    session.messages.push(userMsgObj);
    session.userRequestCount = currentCount + 1;

    // Update session title dynamically on first user message if default
    if (session.title === 'New Career Chat' || session.title === 'New Chat') {
      session.title = message.trim().slice(0, 36) + (message.length > 36 ? '...' : '');
    }

    // 4. Retrieve Student Academic Context
    const profile = await Profile.findOne({ user: req.user._id });
    const activeRoadmap = await Roadmap.findOne({ user: req.user._id, status: 'Active' });

    const studentSkills =
      (profile?.skills || []).map((s) => `${s.name} (${s.proficiency})`).join(', ') || 'None specified yet';

    const academicInfo = profile
      ? `${profile.branch || 'Engineering'}, ${profile.academicYear || 'Student'} (CGPA: ${profile.cgpa || 'N/A'})`
      : 'Student';

    const targetCareer = profile?.targetCareerRole || activeRoadmap?.careerTitle || 'Software Developer';
    const completionPct = activeRoadmap ? `${activeRoadmap.completionPercentage}%` : '0%';
    const nextSkill = activeRoadmap?.nextRecommendedSkill || 'Core fundamentals';

    const systemPrompt = `You are a friendly, intelligent, and natural tech career mentor chatting with a university student named ${req.user.name}.

STUDENT CONTEXT:
- Academic: ${academicInfo}
- Known Skills: ${studentSkills}
- Target Career Path: ${targetCareer}
- Roadmap Progress: ${completionPct}
- Next Milestone: ${nextSkill}

CONVERSATION RULES:
1. Talk like a real, smart human mentor—friendly, relaxed, and concise. Avoid robotic speeches, repetitive disclaimers, or unneeded bullet points for simple questions.
2. For casual questions or small talk (e.g., "what are you doing?", "how are you?", "hi", "hey whatsup"), reply conversationally in 1-2 natural sentences like a real mentor.
3. Use engaging and natural emojis (e.g., 🚀, 💡, ⚡, 🎯, 💻, ✨, 🔥, 🛠️) in your responses to make the chat lively and motivating!
4. When presenting project titles or sections, use clean bold titles (e.g. **1. Project Title 🚀**) rather than Markdown hash symbols (avoid #, ##, ###).
5. When the student asks for technical advice, project ideas, roadmaps, or interview prep, give sharp, high-value, and practical advice tailored to their skills.
6. Keep answers readable, clean, and directly answering what was asked without unnecessary fluff.`;

    // Multi-turn context history (last 6 messages)
    const recentHistory = (session.messages || [])
      .slice(-6, -1)
      .map((m) => `${m.sender === 'user' ? 'Student' : 'Mentor'}: ${m.text}`)
      .join('\n');

    const promptWithHistory = `${systemPrompt}

${recentHistory ? `RECENT CONVERSATION:\n${recentHistory}\n` : ''}
Student: "${message}"
Mentor:`;

    let replyText = '';

    // Multi-tier Fallback Model Chain
    const candidateModels = [
      'gemini-3.5-flash',
      'gemini-3.6-flash',
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-3.8-flash',
    ];

    if (process.env.GEMINI_API_KEY) {
      for (const modelName of candidateModels) {
        try {
          const gemini = getGeminiModel(modelName);
          if (gemini) {
            const result = await gemini.generateContent(promptWithHistory, {
              signal: AbortSignal.timeout(5000),
            });
            const resText = result?.response?.text();

            if (resText) {
              replyText = resText;
              break;
            }
          }
        } catch (geminiError) {
          console.warn(`⚠️ Gemini (${modelName}) issue:`, geminiError.message || geminiError);
        }
      }
    }

    // Fallback Smart Conversational Response Engine if Gemini was unavailable
    if (!replyText) {
      const lower = message.toLowerCase().trim();

      const isGreeting =
        ['hi', 'hello', 'hey', 'hii', 'hola', 'namaste', 'good morning', 'good evening', 'whatsup', "what's up", 'whats up', 'sup', 'wassup', 'yo'].includes(lower) ||
        lower.startsWith('hi') ||
        lower.startsWith('hello') ||
        lower.startsWith('hey') ||
        lower.startsWith('yo ') ||
        lower.includes('whatsup') ||
        lower.includes('whats up') ||
        lower.includes("what's up") ||
        lower.includes('wassup') ||
        lower.includes('how are you') ||
        lower.includes('how r u') ||
        lower.includes("how's it going") ||
        lower.includes('how is it going');

      if (isGreeting) {
        replyText = `Hey **${req.user?.name?.split(' ')[0] || 'there'}**! 👋 Everything is going great, ready to help you level up!\n\n` +
          `I have your profile as an aspiring **${targetCareer}** loaded and ready.\n\n` +
          `Here are a few quick things we can do together:\n` +
          `• 💡 **"Suggest portfolio projects"** tailored for your resume\n` +
          `• 📅 **"Make me a study plan"** to master **${nextSkill}**\n` +
          `• 🎯 **"What should I learn next?"** to bridge your skill gap\n` +
          `• 💼 **"Interview questions for ${targetCareer}"**\n\n` +
          `What would you like to explore today?`;
      } else if (lower.includes('project') || lower.includes('build')) {
        replyText = `Here are 2 high-impact portfolio projects tailored for your goal of becoming a **${targetCareer}** based on your current skills (${studentSkills}):\n\n` +
          `1. **Full-Stack Intelligent Analytics Platform**:\n` +
          `   - **Tech Stack:** React, Tailwind CSS, Node.js, Express, MongoDB\n` +
          `   - **Key Feature:** Real-time data visualization with interactive filters, JWT authentication, and automated export reports.\n\n` +
          `2. **Collaborative Task & Milestone Platform**:\n` +
          `   - **Tech Stack:** Next.js, TypeScript, PostgreSQL / MongoDB, WebSocket\n` +
          `   - **Key Feature:** Live collaborative boards, drag-and-drop kanban, and role-based permissions.\n\n` +
          `💡 *Immediate Next Priority:* Master **${nextSkill}** to build this with confidence!`;
      } else if (lower.includes('study plan') || lower.includes('30 day') || lower.includes('schedule')) {
        replyText = `Here is your customized **30-Day Accelerated Study Plan** for **${targetCareer}**:\n\n` +
          `• **Week 1 (Foundations & Level Up):** Deep dive into core concepts and master **${nextSkill}**.\n` +
          `• **Week 2 (Architecture & APIs):** Build 2 mini-projects focusing on clean code and robust error handling.\n` +
          `• **Week 3 (Integration & State):** Connect complex workflows, authentication, and database indexing.\n` +
          `• **Week 4 (Capstone & Deployment):** Deploy to production, write comprehensive README documentation, and practice technical interview questions!`;
      } else {
        replyText = `Based on your profile as a **${academicInfo}** aiming for **${targetCareer}**, you are currently at **${completionPct}** on your learning roadmap.\n\n` +
          `Your most critical next step is to master **${nextSkill}**. This will directly bridge your skill gap for top industry roles.\n\n` +
          `Would you like recommended project ideas, interview preparation tips, or curated learning resources for this milestone?`;
      }
    }

    // 5. Append Assistant Response to ChatSession & Save to MongoDB
    const assistantMsgObj = {
      sender: 'assistant',
      text: replyText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
      timestamp: new Date(),
    };
    session.messages.push(assistantMsgObj);
    await session.save();

    const contextPercentage = Math.min(100, Math.round((session.userRequestCount / 50) * 100));

    return res.status(200).json({
      success: true,
      reply: replyText,
      sessionId: session._id,
      sessionTitle: session.title,
      userRequestCount: session.userRequestCount,
      contextPercentage,
      limitReached: session.userRequestCount >= 50,
      session: {
        _id: session._id,
        title: session.title,
        userRequestCount: session.userRequestCount,
        contextPercentage,
        messages: session.messages,
        updatedAt: session.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
