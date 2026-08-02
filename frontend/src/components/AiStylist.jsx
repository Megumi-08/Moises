import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux'; // 👉 ADDED useSelector
import { addToCart } from '../redux/cartSlice';
import { Sparkles, User, RefreshCw, Send, ShoppingBag, Eye } from 'lucide-react';
import Loader from './Loader';

const AiStylist = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const messagesEndRef = useRef(null);

  // 👉 PRIVACY FIX 1: Generate a unique storage key based on the logged-in User ID
  const { userInfo } = useSelector((state) => state.auth);
  const storageKey = `moises_ai_chat_${userInfo ? userInfo._id : 'guest'}`;

  // 👉 PRIVACY FIX 2: Securely load initial messages
  const getInitialMessages = useCallback((key) => {
    const saved = localStorage.getItem(key);
    if (saved) {
      const { timestamp, savedMessages } = JSON.parse(saved);
      const now = new Date().getTime();
      const twentyFourHours = 24 * 60 * 60 * 1000;
      
      if (now - timestamp < twentyFourHours) {
        return savedMessages;
      }
    }
    return [{ 
      role: 'ai', 
      text: "Hello! I am **Moises AI Stylist**, your digital fashion consultant. 🌸\n\nI can help you style our current collection, assemble trending coordinates, recommend sizing, or guide you toward perfect layering.\n\n*What kind of look are we crafting today?*" 
    }];
  }, []);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState(() => getInitialMessages(storageKey));

  const starterChips = [
    "Recommend a glowing skincare routine",
    "What's the best dress for a summer date?",
    "Suggest a trendy streetwear look",
    "I need professional office wear"
  ];

  // 👉 PRIVACY FIX 3: Instantly update the chat UI if the user logs in or logs out
  useEffect(() => {
    setMessages(getInitialMessages(storageKey));
  }, [storageKey, getInitialMessages]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify({
      timestamp: new Date().getTime(),
      savedMessages: messages
    }));
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading, storageKey]);

  const handleReset = () => {
    const welcomeMessage = [{ 
      role: 'ai', 
      text: "Hello! I am **Moises AI Stylist**, your digital fashion consultant. 🌸\n\nI can help you style our current collection, assemble trending coordinates, recommend sizing, or guide you toward perfect layering.\n\n*What kind of look are we crafting today?*" 
    }];
    setMessages(welcomeMessage);
    localStorage.setItem(storageKey, JSON.stringify({
      timestamp: new Date().getTime(),
      savedMessages: welcomeMessage
    }));
  };

  const handleSend = async (queryText) => {
    const textToSend = queryText || input;
    if (!textToSend.trim()) return;

    const newUserMsg = { role: 'user', text: textToSend };
    const contextHistory = [...messages, newUserMsg].slice(-6); 
    
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/ai-stylist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: textToSend,
          history: contextHistory
        })
      });

      const data = await response.json();
      
      setMessages(prev => [...prev, {
        role: 'ai',
        text: data.text,
        suggestedProducts: data.suggestedProducts
      }]);

    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', text: "I'm sorry, my styling servers are currently experiencing a massive surge of traffic! Please give me just a moment and try asking again." }]);
    } finally {
      setLoading(false);
    }
  };

  const formatText = (text) => {
    const bolded = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    return { __html: bolded.replace(/\n/g, '<br/>') };
  };

  return (
    <div className="bg-gradient-sunrise" style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', paddingTop: '110px', paddingBottom: '40px' }}>
      
      <div className="glass-panel" style={{ width: '100%', maxWidth: '850px', height: '75vh', display: 'flex', flexDirection: 'column', borderRadius: '24px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.4)', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}>
        
        {/* Header */}
        <div style={{ backgroundColor: '#111', color: '#fff', padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Sparkles size={24} color="#D1A354" className="spin-slow" />
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>Moises AI Stylist</h2>
              <p style={{ margin: 0, fontSize: '12px', color: '#aaa' }}>Personal Fashion Retail Expert</p>
            </div>
          </div>
          <button onClick={handleReset} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <RefreshCw size={16} /> <span style={{ fontSize: '12px' }}>Reset Chat</span>
          </button>
        </div>

        {/* Chat History Area */}
        <div style={{ flex: 1, padding: '30px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px', backgroundColor: '#fafafa' }}>
          {messages.map((msg, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
              
              <div style={{ display: 'flex', gap: '15px', maxWidth: '85%', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
                <div style={{ width: '35px', height: '35px', borderRadius: '50%', backgroundColor: msg.role === 'user' ? '#111' : '#fff', border: msg.role === 'user' ? 'none' : '1px solid #ddd', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>
                  {msg.role === 'user' ? <User size={18} color="#fff" /> : <Sparkles size={18} color="#D1A354" />}
                </div>
                
                <div style={{ backgroundColor: msg.role === 'user' ? '#111' : '#fff', color: msg.role === 'user' ? '#fff' : '#333', padding: '16px 20px', borderRadius: '16px', border: msg.role === 'ai' ? '1px solid #eee' : 'none', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', fontSize: '15px', lineHeight: '1.6' }}>
                  <div dangerouslySetInnerHTML={formatText(msg.text)} />
                </div>
              </div>

              {/* Product Shelf */}
              {msg.suggestedProducts && msg.suggestedProducts.length > 0 && (
                <div style={{ marginTop: '15px', marginLeft: '50px', display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px', maxWidth: '100%' }}>
                  {msg.suggestedProducts.map(prod => (
                    <div key={prod._id} style={{ minWidth: '220px', backgroundColor: '#fff', border: '1px solid #eee', borderRadius: '12px', padding: '12px', display: 'flex', gap: '12px', alignItems: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
                      <img src={prod.images[0]} alt={prod.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '120px' }}>{prod.name}</h4>
                        <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600' }}>₹{prod.price}</p>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button onClick={() => navigate(`/product/${prod._id}`)} style={{ flex: 1, padding: '5px', fontSize: '11px', backgroundColor: '#f5f5f5', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', display: 'flex', justifyContent: 'center', gap: '4px' }}><Eye size={12}/> View</button>
                          <button onClick={() => dispatch(addToCart({...prod, cartQuantity: 1, size: 'M'}))} style={{ flex: 1, padding: '5px', fontSize: '11px', backgroundColor: '#111', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', justifyContent: 'center', gap: '4px' }}><ShoppingBag size={12}/> Add</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', gap: '15px', maxWidth: '85%' }}>
              <div style={{ width: '35px', height: '35px', borderRadius: '50%', backgroundColor: '#fff', border: '1px solid #ddd', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><Sparkles size={18} color="#D1A354" /></div>
              <div style={{ backgroundColor: '#fff', padding: '10px 20px', borderRadius: '16px', border: '1px solid #eee' }}>
                <Loader text="Styling..." />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area & Custom Starter Chips */}
        <div style={{ backgroundColor: '#fff', padding: '20px', borderTop: '1px solid #eee' }}>
          
          <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', marginBottom: '15px', paddingBottom: '5px' }}>
            {starterChips.map((chip, idx) => (
              <button key={idx} onClick={() => handleSend(chip)} style={{ whiteSpace: 'nowrap', padding: '8px 16px', backgroundColor: '#f9f9f9', border: '1px solid #ddd', borderRadius: '20px', fontSize: '12px', color: '#555', cursor: 'pointer', transition: 'all 0.2s' }}>
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Moises AI Stylist how to style a look, or ask for sizing guides..."
              style={{ flex: 1, padding: '15px 20px', backgroundColor: '#f5f5f5', border: '1px solid #eee', borderRadius: '30px', fontSize: '14px', outline: 'none' }}
            />
            <button type="submit" disabled={!input.trim() || loading} style={{ width: '50px', height: '50px', borderRadius: '50%', backgroundColor: input.trim() ? '#111' : '#ccc', color: '#fff', border: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: input.trim() ? 'pointer' : 'not-allowed', transition: 'background-color 0.3s' }}>
              <Send size={18} style={{ marginLeft: '3px' }} />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};

export default AiStylist;