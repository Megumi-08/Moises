import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function SplitText({
  text,
  as: Tag = 'h1',
  className = '',
  style = {},
  delay = 0,
  stagger = 0.06,
  duration = 0.75,
  triggerOnScroll = false,
}) {
  const rootRef = useRef(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const ctx = gsap.context(() => {
      const words = el.querySelectorAll('.rb-split-word');
      if (!words.length) return;

      const animVars = {
        yPercent: 0,
        opacity: 1,
        duration,
        stagger,
        delay,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      };

      if (triggerOnScroll) {
        animVars.scrollTrigger = {
          trigger: el,
          start: 'top 88%',
          once: true,
        };
      }

      gsap.fromTo(
        words,
        { yPercent: 110, opacity: 0 },
        animVars
      );
    }, rootRef);

    return () => ctx.revert();
  }, [text, delay, stagger, duration, triggerOnScroll]);

  const segments = String(text || '').split(' ');

  return (
    <Tag ref={rootRef} className={`rb-split-text ${className}`} style={style}>
      {segments.map((word, idx) => (
        <span key={`${word}-${idx}`} className="rb-split-mask">
          <span className="rb-split-word">{word}</span>
          {idx < segments.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </Tag>
  );
}

export default SplitText;
