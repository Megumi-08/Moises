import { GoogleGenAI, Type } from '@google/genai';
import Product from '../models/Product.js';
import { isDbConnected, mockProducts } from '../mockStore.js';

export const askAiStylist = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        text: 'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
        suggestedProducts: [],
      });
    }

    // 1. Fetch the catalog from MongoDB or in-memory fallback
    const products = isDbConnected()
      ? await Product.find({}).select('_id name category price description')
      : mockProducts.map(({ _id, name, category, price, description }) => ({
          _id,
          name,
          category,
          price,
          description,
        }));

    // 2. Initialize @google/genai client
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    // 3. System instruction with catalog
    const systemInstruction = `You are "Moises AI Stylist", a highly professional, elegant fashion consultant at Moises Shop.
Personality: sophisticated, friendly, expert in styling, trending fits, and coordinates.
Tone: warm, platonic, chic, inspiring.

Here is the EXACT catalog of active products in our store:
${JSON.stringify(products, null, 2)}

INSTRUCTIONS:
1. Answer the user's fashion/styling query using short, punchy Markdown (bolding, lists).
2. Recommend 1 to 3 products from the catalog that fit their query perfectly.
3. If the user is just saying "Hi", greeting you, or asking a non-shopping question, be polite and conversational, and simply return an empty array [] for suggestedProductIds.
4. You MUST ALWAYS respond with a JSON object matching this schema EXACTLY:
{
  "text": "Your elegant markdown styling advice or greeting",
  "suggestedProductIds": ["ID_1", "ID_2"]
}
5. CRITICAL: Only use the exact '_id' strings from the catalog provided. Do not make up IDs.`;

    // 4. Format history for Gemini
    const formattedHistory = (Array.isArray(history) ? history : [])
      .filter((msg) => msg && msg.text)
      .map((msg) => ({
        role: msg.role === 'ai' ? 'model' : 'user',
        parts: [{ text: msg.text }],
      }));

    // Ensure the latest user message is included at the end
    const lastMsg = formattedHistory[formattedHistory.length - 1];
    if (!lastMsg || lastMsg.role !== 'user' || lastMsg.parts[0]?.text !== message) {
      formattedHistory.push({
        role: 'user',
        parts: [{ text: message }],
      });
    }

    // 5. Generate response
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: formattedHistory,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            suggestedProductIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['text', 'suggestedProductIds'],
        },
      },
    });

    const aiResponse = JSON.parse((response.text ?? '{}').trim());

    // 6. Fetch full product data for suggested IDs
    let suggestedProducts = [];
    if (Array.isArray(aiResponse.suggestedProductIds) && aiResponse.suggestedProductIds.length > 0) {
      if (isDbConnected()) {
        suggestedProducts = await Product.find({
          _id: { $in: aiResponse.suggestedProductIds },
        });
      } else {
        const idSet = new Set(aiResponse.suggestedProductIds.map(String));
        suggestedProducts = mockProducts.filter((p) => idSet.has(String(p._id)));
      }
    }

    res.json({
      text: aiResponse.text || '',
      suggestedProducts,
    });
  } catch (error) {
    console.error('AI Stylist Error:', error);
    res.status(500).json({
      text: 'I apologize, my styling servers are currently experiencing a surge of traffic! Please give me just a moment and try asking again.',
      suggestedProducts: [],
    });
  }
};