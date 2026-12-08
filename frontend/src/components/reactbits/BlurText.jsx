import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function BlurText({
  text,
  as: Tag = 'p',
  className = '',
  style = {},
  delay = 0.25,
  stagger = 0.035,
  triggerOnScroll = false,
}) {
  const rootRef = useRef(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const ctx = gsap.context(() => {
      const tokens = el.querySelectorAll('.rb-blur-word');
      if (!tokens.length) return;

      const animVars = {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: 0.65,
        stagger,
        delay,
        ease: 'power3.out',
        clearProps: 'transform,opacity,filter',
      };

      if (triggerOnScroll) {
        animVars.scrollTrigger = {
          trigger: el,
          start: 'top 90%',
          once: true,
        };
      }

      gsap.fromTo(
        tokens,
        { opacity: 0, y: 12, filter: 'blur(8px)' },
        animVars
      );
    }, rootRef);

    return () => ctx.revert();
  }, [text, delay, stagger, triggerOnScroll]);

  const words = String(text || '').split(' ');

  return (
    <Tag ref={rootRef} className={`rb-blur-text ${className}`} style={style}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="rb-blur-word">
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </Tag>
  );
}

export default BlurText;
