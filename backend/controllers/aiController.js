import { GoogleGenerativeAI } from '@google/generative-ai';
import Product from '../models/Product.js';

export const askAiStylist = async (req, res) => {
  try {
    const { message, history } = req.body;

    // 1. Fetch the REAL catalog from MongoDB
    const products = await Product.find({}).select('_id name category price description');
    
    // 2. Initialize Gemini (UPGRADED TO 3.6 TO BYPASS TRAFFIC)
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ 
      model: "gemini-3.6-flash", 
      generationConfig: {
        responseMimeType: "application/json", 
      }
    });

    // 3. The Real-Data System Prompt
    const systemInstruction = `You are "Moises AI Stylist", a highly professional, elegant fashion consultant at Moises Shop.
    Personality: sophisticated, friendly, expert in styling, trending fits, and coordinates.
    Tone: warm, platonic, chic, inspiring.

    Here is the EXACT catalog of active products in our MongoDB database:
    ${JSON.stringify(products, null, 2)}

    INSTRUCTIONS:
    1. Answer the user's fashion/styling query using short, punchy Markdown (bolding, lists).
    2. Recommend 1 to 3 products from the catalog that fit their query perfectly.
    3. If the user is just saying "Hi", greeting you, or asking a non-shopping question, be polite and conversational, and simply return an empty array [] for suggestedProductIds.
    4. You MUST ALWAYS respond with a JSON object matching this schema EXACTLY:
    {
      "text": "Your elegant markdown styling advice or greeting",
      "suggestedProductIds": ["MongoDB_ID_1", "MongoDB_ID_2"] 
    }
    5. CRITICAL: Only use the exact '_id' strings from the catalog provided. Do not make up IDs.`;

    // 4. Format history for Gemini
    const formattedHistory = history.map(msg => ({
      role: msg.role === 'ai' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    }));

    const chat = model.startChat({
      history: [
        { role: "user", parts: [{ text: systemInstruction }] },
        { role: "model", parts: [{ text: "Understood. I will act as Moises AI Stylist and strictly return JSON matching the catalog." }] },
        ...formattedHistory
      ]
    });

    // 5. Send User Message
    const result = await chat.sendMessage(message);
    const aiResponse = JSON.parse(result.response.text());

    // 6. Fetch full product data for suggested IDs
    let suggestedProducts = [];
    if (aiResponse.suggestedProductIds && aiResponse.suggestedProductIds.length > 0) {
      suggestedProducts = await Product.find({ 
        _id: { $in: aiResponse.suggestedProductIds } 
      });
    }

    res.json({
      text: aiResponse.text,
      suggestedProducts: suggestedProducts
    });

  } catch (error) {
    console.error("AI Stylist Error:", error);
    res.status(500).json({ 
      text: "I apologize, my styling servers are currently experiencing a massive surge of traffic! Please give me just a moment and try asking again.",
      suggestedProducts: []
    });
  }
};