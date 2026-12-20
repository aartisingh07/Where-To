import PomodoroTimer from './PomodoroTimer';
import TodoList from './TodoList';

const StudyLounge = ({ socket, roomId }) => {
  return (
    <div className="flex-1 flex flex-col p-6 md:p-8 overflow-y-auto max-w-5xl mx-auto w-full justify-start animate-fade-in">
      <div className="border-b border-hairline pb-5 mb-8 flex-shrink-0">
        <span className="editorial-kicker block mb-1.5">Quiet Table</span>
        <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-ink mb-1">
          Study Lounge
        </h2>
        <p className="text-ink-secondary text-sm max-w-xl">
          Sync your Pomodoro blocks with the room while keeping your own task ledger beside it.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="w-full">
          <PomodoroTimer socket={socket} roomId={roomId} />
        </div>
        <div className="w-full">
          <TodoList />
        </div>
      </div>
    </div>
  );
};

export default StudyLounge;
