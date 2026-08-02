import React from 'react';

const Loader = ({ text = "Loading..." }) => {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', width: '100%', padding: '50px 0' }}>
      <style>
        {`
          .orb-loader-container {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 160px;
            height: 160px;
          }
          
          .glowing-orb {
            position: absolute;
            width: 100%;
            height: 100%;
            border-radius: 50%;
            /* Beautiful Purple/Pink/Blue gradient to match the screenshot */
            background: linear-gradient(45deg, #a855f7, #ec4899, #3b82f6);
            background-size: 200% 200%;
            animation: gradientPulse 3s ease infinite, orbSpin 4s linear infinite;
            filter: blur(15px);
            opacity: 0.85;
          }
          
          .orb-core {
            position: absolute;
            width: 75%;
            height: 75%;
            background: linear-gradient(45deg, #a855f7, #ec4899);
            border-radius: 50%;
            z-index: 1;
            box-shadow: inset 0 0 20px rgba(255,255,255,0.3);
          }
          
          .orb-loader-text {
            position: relative;
            z-index: 2;
            color: white;
            font-weight: 500;
            font-size: 15px;
            letter-spacing: 1px;
            font-family: 'Inter', sans-serif;
            text-shadow: 0 2px 4px rgba(0,0,0,0.2);
          }

          @keyframes gradientPulse {
            0% { background-position: 0% 50%; transform: scale(0.95); }
            50% { background-position: 100% 50%; transform: scale(1.05); }
            100% { background-position: 0% 50%; transform: scale(0.95); }
          }
          
          @keyframes orbSpin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
      
      <div className="orb-loader-container">
        <div className="glowing-orb"></div>
        <div className="orb-core"></div>
        <span className="orb-loader-text">{text}</span>
      </div>
    </div>
  );
};

export default Loader;