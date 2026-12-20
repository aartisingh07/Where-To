import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Coffee, BookOpen } from 'lucide-react';
import { toast } from 'react-toastify';

const PomodoroTimer = ({ socket, roomId }) => {
  const [timerState, setTimerState] = useState({
    timeLeft: 1500,
    duration: 1500,
    isRunning: false,
    mode: 'work',
    workDuration: 1500,
    breakDuration: 300,
  });

  const handleSetDuration = (workMin, breakMin) => {
    socket?.emit('set-timer-duration', {
      roomId,
      workDuration: workMin,
      breakDuration: breakMin,
    });
  };

  useEffect(() => {
    if (!socket || !roomId) return;

    // Get current timer state from server
    socket.emit('get-timer-state', { roomId });

    socket.on('timer-update', (state) => {
      setTimerState(state);
    });

    socket.on('timer-cycle-complete', ({ mode }) => {
      toast.success(
        mode === 'work'
          ? 'Break finished — back to your session.'
          : 'Focus block complete. Take a short breather.'
      );
    });

    return () => {
      socket.off('timer-update');
      socket.off('timer-cycle-complete');
    };
  }, [socket, roomId]);

  const handleStart = () => {
    socket?.emit('start-timer', { roomId });
  };

  const handlePause = () => {
    socket?.emit('pause-timer', { roomId });
  };

  const handleReset = () => {
    socket?.emit('reset-timer', { roomId });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const { timeLeft, duration, isRunning, mode, workDuration, breakDuration } = timerState;

  // Calculate SVG stroke offset
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const percentage = duration > 0 ? timeLeft / duration : 0;
  const strokeDashoffset = circumference - percentage * circumference;

  const isWork = mode === 'work';

  return (
    <div className="editorial-card p-6 sm:p-7 flex flex-col items-center text-center justify-center max-w-sm w-full mx-auto">
      <div className="flex items-center justify-between w-full mb-6 pb-3.5 border-b border-hairline">
        <span className="editorial-kicker">Shared Timer</span>
        {isWork ? (
          <span className="badge-terracotta inline-flex items-center gap-1.5">
            <BookOpen size={11} strokeWidth={1.5} /> Focus Session
          </span>
        ) : (
          <span className="badge-olive inline-flex items-center gap-1.5">
            <Coffee size={11} strokeWidth={1.5} /> Short Break
          </span>
        )}
      </div>

      {/* Calm typographic SVG progress dial */}
      <div className="relative w-52 h-52 mb-6">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="transparent"
            stroke="var(--border-hairline)"
            strokeWidth="3"
          />
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="transparent"
            stroke={isWork ? 'var(--accent-terracotta)' : 'var(--accent-olive)'}
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-300"
          />
        </svg>

        {/* Center Countdown Display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-serif font-semibold text-ink tracking-tight leading-none mb-1.5 tabular-nums">
            {formatTime(timeLeft)}
          </span>
          <span className="editorial-kicker">
            {isRunning ? (isWork ? 'In Session' : 'Resting') : 'Paused'}
          </span>
        </div>
      </div>

      {/* Timer Controls */}
      <div className="flex items-center gap-3 w-full justify-center">
        <button
          onClick={handleReset}
          className="btn-secondary w-11 h-11 p-0"
          title="Reset Timer"
          aria-label="Reset timer"
        >
          <RotateCcw size={16} strokeWidth={1.5} />
        </button>

        {!isRunning ? (
          <button
            onClick={handleStart}
            className={`px-7 h-11 rounded-md font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors ${
              isWork ? 'btn-primary' : 'btn-olive'
            }`}
            title="Start Timer"
          >
            <Play size={16} strokeWidth={1.5} />
            <span>Start</span>
          </button>
        ) : (
          <button
            onClick={handlePause}
            className="btn-secondary px-7 h-11 text-sm"
            title="Pause Timer"
          >
            <Pause size={16} strokeWidth={1.5} />
            <span>Pause</span>
          </button>
        )}
      </div>

      {/* Custom Duration Configuration */}
      <div className="mt-7 pt-5 border-t border-hairline grid grid-cols-2 gap-3 w-full text-left">
        <div>
          <label className="editorial-kicker block mb-1.5">Focus</label>
          <select
            value={Math.round((workDuration || 1500) / 60)}
            onChange={(e) =>
              handleSetDuration(parseInt(e.target.value), Math.round((breakDuration || 300) / 60))
            }
            className="input-field py-2 text-xs cursor-pointer"
          >
            <option value="5">5 mins</option>
            <option value="10">10 mins</option>
            <option value="15">15 mins</option>
            <option value="25">25 mins</option>
            <option value="40">40 mins</option>
            <option value="60">60 mins</option>
          </select>
        </div>

        <div>
          <label className="editorial-kicker block mb-1.5">Break</label>
          <select
            value={Math.round((breakDuration || 300) / 60)}
            onChange={(e) =>
              handleSetDuration(Math.round((workDuration || 1500) / 60), parseInt(e.target.value))
            }
            className="input-field py-2 text-xs cursor-pointer"
          >
            <option value="3">3 mins</option>
            <option value="5">5 mins</option>
            <option value="10">10 mins</option>
            <option value="15">15 mins</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default PomodoroTimer;
