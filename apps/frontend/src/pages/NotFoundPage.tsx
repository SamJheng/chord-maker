import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="p-6">
      <div className="max-w-xl mx-auto card bg-base-100">
        <div className="card-body items-center text-center py-16">
          <h1 className="text-3xl font-bold">找不到頁面</h1>
          <p className="text-base-content/60">這個網址不存在，或歌譜已被移除。</p>
          <Link to="/songs" className="btn btn-primary mt-4">
            回到歌譜列表
          </Link>
        </div>
      </div>
    </div>
  );
}
