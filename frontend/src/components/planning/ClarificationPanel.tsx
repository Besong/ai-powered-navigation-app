import { useState } from "react";
import {
  MessageCircleQuestion,
  ArrowRight,
} from "lucide-react";

interface ClarificationPanelProps {
  question: string;
  onAnswer: (answer: string) => void;
  isLoading: boolean;
}

export default function ClarificationPanel({
  question,
  onAnswer,
  isLoading,
}: ClarificationPanelProps) {
  const [answer, setAnswer] = useState("");

  function submitAnswer() {
    if (!answer.trim() || isLoading) {
      return;
    }

    onAnswer(answer.trim());
    setAnswer("");
  }

  return (
    <section className="mx-5 mb-5 rounded-xl
                        border border-amber-200
                        bg-amber-50 p-4">

      <div className="mb-3 flex items-center
                      gap-2 text-amber-800">
        <MessageCircleQuestion size={20} />

        <h3 className="font-semibold text-sm">
          More information needed
        </h3>
      </div>

      <p className="mb-3 text-sm text-slate-700">
        {question}
      </p>

      <input
        value={answer}
        onChange={(event) =>
          setAnswer(event.target.value)
        }
        maxLength={1000}
        placeholder="Enter your answer"
        disabled={isLoading}
        className="w-full rounded-lg
                   border border-amber-200
                   bg-white px-3 py-2.5
                   text-sm outline-none
                   focus:border-amber-500"
      />

      <button
        onClick={submitAnswer}
        disabled={!answer.trim() || isLoading}
        className="mt-3 flex w-full items-center
                   justify-center gap-2
                   rounded-lg bg-amber-600
                   px-3 py-2.5 text-sm
                   font-medium text-white
                   hover:bg-amber-700
                   disabled:opacity-50"
      >
        Continue planning
        <ArrowRight size={16} />
      </button>

    </section>
  );
}