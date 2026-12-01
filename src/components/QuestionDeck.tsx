import { ArrowRight } from 'lucide-react';
import type { RoundStatus, TriviaQuestion } from '../game/types';

interface QuestionDeckProps {
  question: TriviaQuestion;
  roundStatus: RoundStatus;
  selectedOptionIndex: number | null;
  isLastRound: boolean;
  onSelectOption: (index: number) => void;
  onNextRound: () => void;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;

export function QuestionDeck({
  question,
  roundStatus,
  selectedOptionIndex,
  isLastRound,
  onSelectOption,
  onNextRound,
}: QuestionDeckProps) {
  const isLocked = roundStatus !== 'question';

  return (
    <section
      aria-label="Pregunta y respuestas"
      className="w-full flex flex-col gap-2.5 sm:gap-3 shrink-0"
    >
      {/* Brutalist Question Box with Visual Masking Tape Corners */}
      <div className="relative bg-[#FFFFFF] border-[4px] border-[#111111] shadow-hard px-4 pt-5 pb-3.5 sm:px-6 sm:pt-6 sm:pb-4">
        {/* Masking Tape Corner Strips */}
        <div
          aria-hidden="true"
          className="tape-strip w-12 h-4 absolute -top-2.5 -left-2 -rotate-12 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="tape-strip w-12 h-4 absolute -top-2.5 -right-2 rotate-12 pointer-events-none"
        />

        {/* Category Stamp */}
        <div className="inline-block bg-[#111111] text-[#FFE600] font-mono-tech text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2 py-0.5 mb-2 -rotate-1">
          {question.categoryLabel}
        </div>

        <h2
          className="font-display text-sm sm:text-lg md:text-xl leading-snug text-[#111111] text-balance"
          data-testid="question-prompt"
        >
          {question.prompt}
        </h2>
      </div>

      {/* 2x2 Tactile Mechanical Keycap Answer Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
        {question.options.map((optionText, index) => {
          const isSelected = selectedOptionIndex === index;
          const isCorrectOption = index === question.correctIndex;

          let cardClass = 'bg-[#FFFFFF] text-[#111111] hover:bg-[#FFE600]';
          let keycapClass = 'bg-[#FFE600] text-[#111111]';

          if (isLocked) {
            if (isCorrectOption) {
              cardClass = 'bg-[#00E676] text-[#111111]';
              keycapClass = 'bg-[#111111] text-[#00E676]';
            } else if (isSelected && !isCorrectOption) {
              cardClass = 'bg-[#FF2A2A] text-[#FFFFFF]';
              keycapClass = 'bg-[#111111] text-[#FF2A2A]';
            } else {
              cardClass = 'bg-[#EAE6DC] text-[#111111]/60';
              keycapClass = 'bg-[#D8D3C6] text-[#111111]/60';
            }
          }

          return (
            <button
              key={`${question.id}-opt-${index}`}
              type="button"
              disabled={isLocked}
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectOption(index);
              }}
              aria-label={`Opción ${OPTION_KEYS[index]}: ${optionText}`}
              className={`w-full min-h-[44px] sm:min-h-[66px] border-[3px] border-[#111111] px-3 py-1.5 sm:px-4 sm:py-2.5 flex items-center gap-2.5 text-left cursor-pointer disabled:cursor-default ${
                isLocked ? 'shadow-hard-sm' : 'btn-mechanical'
              } ${cardClass}`}
            >
              <span
                className={`font-mono-tech font-extrabold text-xs sm:text-sm px-2 py-1 border-[2px] border-[#111111] shrink-0 leading-none ${keycapClass}`}
              >
                [{OPTION_KEYS[index]}]
              </span>
              <span className="font-bold text-xs sm:text-sm md:text-base leading-tight flex-1">
                {optionText}
              </span>
            </button>
          );
        })}
      </div>

      {/* Post-Answer Advance CTA */}
      {isLocked && (
        <div className="flex justify-end pt-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onNextRound();
            }}
            data-testid="next-round-btn"
            className="w-full sm:w-auto bg-[#FFE600] text-[#111111] border-[3px] border-[#111111] btn-mechanical px-5 py-2.5 font-display text-sm sm:text-base uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>
              {isLastRound ? 'VER VEREDICTO FINAL' : 'SIGUIENTE RONDA'}
            </span>
            <ArrowRight className="w-5 h-5" strokeWidth={3} />
          </button>
        </div>
      )}
    </section>
  );
}
