import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';

export const TextReveal = ({ text, maxLines = 6 }: { text: string; maxLines?: number }) => {
  const [displayText, setDisplayText] = useState('');
  const [isRevealed, setIsRevealed] = useState(false);

  // Truncate text to maxLines
  const truncatedText = useCallback(() => {
    const lines = text.split('\n');
    if (lines.length > maxLines) {
      return lines.slice(0, maxLines).join('\n') + '\n...';
    }
    return text;
  }, [text, maxLines]);

  useEffect(() => {
    setDisplayText('');
    setIsRevealed(false);

    const fullText = truncatedText();
    let currentIndex = 0;
    let isCancelled = false;

    const type = () => {
      if (isCancelled) return;

      if (currentIndex <= fullText.length) {
        setDisplayText(fullText.slice(0, currentIndex));

        const currentChar = fullText[currentIndex];

        // 🧠 Dynamic speed
        let delay = 15;

        if (currentChar === '.' || currentChar === '\n') delay = 120;
        else if (currentChar === ',' || currentChar === ':') delay = 60;
        else if (currentChar === ' ') delay = 20;
        else if (Math.random() < 0.1) delay = 40;

        currentIndex += 1;

        setTimeout(type, delay);
      } else {
        setIsRevealed(true);
      }
    };

    type();

    return () => {
      isCancelled = true;
    };
  }, [text, truncatedText]);

  return (
    <div className="relative">
      {/* Glitch effect overlay when revealed */}
      {isRevealed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.1, 0, 0.1, 0] }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="absolute inset-0 bg-primary/20 pointer-events-none"
        />
      )}
      <span className="relative z-10 break-words text-white text-base">
        {displayText}
        {!isRevealed && (
          <motion.span
            animate={{ opacity: [1, 0] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="inline-block w-1 h-4 bg-primary ml-0.5 align-middle"
          />
        )}
      </span>
    </div>
  );
};
