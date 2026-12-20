import { useState, useEffect } from 'react';
import { Plus, Trash2, Check, ListChecks } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const TodoList = () => {
  const { user } = useAuth();
  const [todos, setTodos] = useState([]);
  const [input, setInput] = useState('');

  const storageKey = `whereto_todos_${user?._id || 'guest'}`;

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setTodos(JSON.parse(saved));
      } catch (err) {
        console.error('Failed to parse saved todos:', err);
      }
    }
  }, [storageKey]);

  // Save to localStorage when todos state changes
  const saveTodos = (newTodos) => {
    setTodos(newTodos);
    localStorage.setItem(storageKey, JSON.stringify(newTodos));
  };

  const handleAdd = () => {
    if (!input.trim()) return;

    const newTodo = {
      id: Date.now().toString(),
      text: input.trim(),
      completed: false,
    };

    saveTodos([...todos, newTodo]);
    setInput('');
  };

  const handleToggle = (id) => {
    const updated = todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    saveTodos(updated);
  };

  const handleDelete = (id) => {
    const filtered = todos.filter((t) => t.id !== id);
    saveTodos(filtered);
  };

  const remaining = todos.filter((t) => !t.completed).length;

  return (
    <div className="editorial-card p-6 sm:p-7 w-full max-w-sm mx-auto flex flex-col justify-start min-h-[380px]">
      <div className="flex items-center justify-between mb-5 border-b border-hairline pb-3.5">
        <div className="flex items-center gap-2">
          <ListChecks size={15} strokeWidth={1.5} className="text-terracotta" />
          <h3 className="font-serif font-semibold text-ink text-base">Personal Tasks</h3>
        </div>
        <span className="badge-neutral">{remaining} left</span>
      </div>

      {/* Task input */}
      <div className="flex gap-2 mb-5">
        <input
          type="text"
          placeholder="Add a goal for this block..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          maxLength={80}
          className="input-field flex-1 py-2 text-xs"
        />
        <button
          onClick={handleAdd}
          disabled={!input.trim()}
          className="btn-primary px-3 py-2 flex-shrink-0"
          aria-label="Add task"
        >
          <Plus size={15} strokeWidth={1.75} />
        </button>
      </div>

      {/* List items */}
      <div className="flex-1 overflow-y-auto space-y-2 max-h-[260px]">
        {todos.length === 0 ? (
          <div className="editorial-card-alt py-10 px-4 text-center">
            <p className="text-ink-muted text-xs italic">
              Nothing listed yet. Jot down one thing to finish this round.
            </p>
          </div>
        ) : (
          todos.map((todo) => (
            <div
              key={todo.id}
              className={`flex items-center justify-between p-2.5 rounded-md border transition-colors group ${
                todo.completed
                  ? 'bg-surface-alt/60 border-hairline text-ink-muted'
                  : 'bg-surface border-hairline text-ink hover:border-hairline-strong'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggle(todo.id)}
                className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0 text-left"
              >
                <div
                  className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-colors flex-shrink-0 ${
                    todo.completed
                      ? 'bg-olive border-olive text-onaccent'
                      : 'border-hairline-strong text-transparent hover:border-terracotta'
                  }`}
                >
                  <Check size={10} strokeWidth={2.5} />
                </div>
                <span className={`text-xs truncate ${todo.completed ? 'line-through' : ''}`}>
                  {todo.text}
                </span>
              </button>

              <button
                onClick={() => handleDelete(todo.id)}
                className="text-ink-muted hover:text-terracotta p-1 rounded-sm transition-colors flex-shrink-0"
                title="Delete Task"
                aria-label="Delete task"
              >
                <Trash2 size={13} strokeWidth={1.5} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TodoList;
