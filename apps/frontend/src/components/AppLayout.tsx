import { NavLink, Outlet } from 'react-router-dom';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `btn btn-sm ${isActive ? 'btn-primary' : 'btn-ghost'}`;

export function AppLayout() {
  return (
    <div className="min-h-screen bg-base-200 print-root">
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
      <Outlet />
    </div>
  );
}
