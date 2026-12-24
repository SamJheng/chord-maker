import { NavLink, Outlet, useLocation } from 'react-router-dom';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `btn btn-sm ${isActive ? 'btn-primary' : 'btn-ghost'}`;

export function AppLayout() {
  const location = useLocation();
  const isAiChat = location.pathname === '/songs/ai';

  return (
    <div
      className={`bg-base-200 print-root ${
        isAiChat ? 'flex h-dvh flex-col overflow-hidden' : 'min-h-screen'
      }`}
    >
      <header className="no-print border-b border-base-300 bg-base-100">
        <div className="max-w-7xl mx-auto px-6 py-3 flex flex-wrap items-center gap-3">
          <NavLink to="/songs" className="font-bold text-lg mr-2">
            Chord Maker
          </NavLink>
          <nav className="flex flex-wrap items-center gap-2">
            <NavLink to="/songs" className={linkClass} end>
              我的歌譜
            </NavLink>
            <NavLink to="/chordpro" className={linkClass}>
              解析工具
            </NavLink>
            <NavLink to="/songs/ai" className={linkClass}>
              AI 助手
            </NavLink>
            <NavLink to="/settings" className={linkClass}>
              設定
            </NavLink>
          </nav>
          <div className="flex-1" />
          <NavLink to="/songs/new" className="btn btn-primary btn-sm">
            + 新增歌譜
          </NavLink>
        </div>
      </header>
      {isAiChat ? (
        <div className="min-h-0 flex-1">
          <Outlet />
        </div>
      ) : (
        <Outlet />
      )}
    </div>
  );
}
