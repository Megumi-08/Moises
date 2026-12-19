import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SearchBox = () => {
  const [keyword, setKeyword] = useState('');
  const navigate = useNavigate();

  const submitHandler = (e) => {
    e.preventDefault();
    if (keyword.trim()) {
      navigate(`/shop?search=${keyword}`);
      setKeyword('');
    } else {
      navigate('/shop');
    }
  };

  return (
    <>
      <style>
        {`
          .animated-search-container {
            position: relative;
            --size-button: 40px;
            color: white;
          }

          .animated-search-input {
            padding-left: var(--size-button);
            height: var(--size-button);
            font-size: 15px;
            border: none;
            color: #FAF8F5;
            width: var(--size-button);
            transition: all ease 0.3s;
            background-color: #1C1917;
            box-shadow: 1.5px 1.5px 3px rgba(24, 18, 12, 0.28), -1.5px -1.5px 3px rgba(250, 248, 245, 0.1);
            border-radius: 50px;
            cursor: pointer;
          }

          .animated-search-input:focus-visible {
            outline: 2px solid #B68A45;
            outline-offset: 2px;
          }

          .animated-search-input:focus,
          .animated-search-input:not(:invalid) {
            width: 200px;
            cursor: text;
            box-shadow: inset 1.5px 1.5px 3px rgba(24, 18, 12, 0.5), inset -1.5px -1.5px 3px rgba(250, 248, 245, 0.1);
          }

          .animated-search-input:focus + .animated-search-icon,
          .animated-search-input:not(:invalid) + .animated-search-icon {
            pointer-events: all;
            cursor: pointer;
          }

          .animated-search-icon {
            position: absolute;
            width: var(--size-button);
            height: var(--size-button);
            top: 0;
            left: 0;
            padding: 10px;
            pointer-events: none;
            background: none;
            border: none;
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .animated-search-icon svg {
            width: 100%;
            height: 100%;
          }
        `}
      </style>

      <form onSubmit={submitHandler} className="animated-search-container">
        <input
          type="text"
          name="text"
          className="animated-search-input"
          required
          placeholder="Type to search..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <button type="submit" className="animated-search-icon">
          <svg xmlns="http://www.w3.org/2000/svg" className="ionicon" viewBox="0 0 512 512">
            <title>Search</title>
            <path
              d="M221.09 64a157.09 157.09 0 10157.09 157.09A157.1 157.1 0 00221.09 64z"
              fill="none"
              stroke="currentColor"
              strokeMiterlimit="10"
              strokeWidth="32"
            ></path>
            <path
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeMiterlimit="10"
              strokeWidth="32"
              d="M338.29 338.29L448 448"
            ></path>
          </svg>
        </button>
      </form>
    </>
  );
};

export default SearchBox;