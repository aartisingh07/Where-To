import { Users, MessageSquare } from 'lucide-react';

const ChatLounge = ({ onlineUsers = [] }) => {
  return (
    <div className="flex-1 flex flex-col p-6 md:p-8 overflow-y-auto max-w-4xl mx-auto w-full justify-center items-center animate-fade-in">
      <div className="text-center mb-8 max-w-md">
        <div className="w-11 h-11 rounded-md bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta mx-auto mb-4">
          <MessageSquare size={20} strokeWidth={1.5} />
        </div>
        <span className="editorial-kicker block mb-1.5">Open Lounge</span>
        <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-ink mb-2">
          Just Catching Up
        </h2>
        <p className="text-ink-secondary text-sm leading-relaxed">
          No agenda, no countdown. Keep the chat panel open and figure out the night as you go.
        </p>
      </div>

      {/* Squad Presence Panel */}
      <div className="editorial-card p-6 w-full max-w-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-hairline">
            <h3 className="font-serif font-semibold text-ink text-base flex items-center gap-2">
              <Users size={16} strokeWidth={1.5} className="text-terracotta" />
              <span>In the Room</span>
            </h3>
            <span className="badge-olive">{onlineUsers.length} active</span>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[220px] pr-1">
            {onlineUsers.length === 0 ? (
              <p className="text-ink-muted text-xs italic py-6 text-center">
                Waiting for the rest of the squad...
              </p>
            ) : (
              onlineUsers.map((member) => (
                <div
                  key={member.socketId || member.userId}
                  className="editorial-card-alt flex items-center justify-between gap-2.5 p-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-olive-soft border border-olive-border flex items-center justify-center text-xs font-serif font-semibold text-olive uppercase flex-shrink-0">
                      {member.username?.[0]}
                    </div>
                    <span className="text-ink text-xs font-medium truncate">{member.username}</span>
                  </div>
                  <span className="w-2 h-2 bg-olive rounded-full flex-shrink-0" title="Online" />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatLounge;
