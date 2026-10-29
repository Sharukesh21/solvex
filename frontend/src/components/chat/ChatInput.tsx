import { MODES } from './ChatControls';

interface ChatInputProps {
  input: string;
  setInput: (val: string) => void;
  sendMessage: () => void;
  loading: boolean;
  mode: string;
}

export function ChatInput({ input, setInput, sendMessage, loading, mode }: ChatInputProps) {
  return (
    <div className="bg-white border-t border-gray-200 p-4 rounded-b-xl">
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          placeholder={`Ask a Physics question... (${MODES.find(m=>m.id===mode)?.label} mode)`}
          className="flex-1 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
        >
          Send ⚡
        </button>
      </div>
      <p className="text-xs text-gray-400 mt-2 text-center">
        Answers sourced exclusively from Tamil Nadu State Board Physics textbooks
      </p>
    </div>
  );
}
