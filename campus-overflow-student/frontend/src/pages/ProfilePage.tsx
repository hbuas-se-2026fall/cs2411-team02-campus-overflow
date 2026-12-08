import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import type { LedgerEntry, Page, ReputationProfile } from '../types';

export function ProfilePage() {
  const { id } = useParams();
  const userId = Number(id);
  const [profile, setProfile] = useState<ReputationProfile | null>(null);
  const [ledger, setLedger] = useState<Page<LedgerEntry> | null>(null);
  const [ledgerDenied, setLedgerDenied] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .reputation(userId)
      .then(setProfile)
      .catch((e) => setError((e as Error).message));
    api
      .ledger(userId, page)
      .then((r) => {
        setLedger(r);
        setLedgerDenied(false);
      })
      .catch(() => setLedgerDenied(true));
  }, [userId, page]);

  if (!profile) return <p className="muted">{error || '加载中…'}</p>;

  const showPoints = profile.availablePoints !== null && profile.availablePoints !== undefined;

  return (
    <div className="layout">
      <section>
        <h1>{profile.displayName}</h1>
        <p className="muted">
          声誉值 <b className="score-strong">{profile.reputation}</b>
        </p>
        {showPoints && (
          <p className="muted">
            可用积分 <b>{profile.availablePoints}</b> · 冻结 <b>{profile.frozenPoints ?? 0}</b>（仅本人可见）
          </p>
        )}

        <h2>徽章</h2>
        {profile.badges.length === 0 ? (
          <p className="muted">还没有获得徽章。回答问题、被采纳都会解锁徽章。</p>
        ) : (
          <ul className="badges">
            {profile.badges.map((b) => (
              <li key={b.code}>
                <span className="badge-chip">{b.name}</span>
                <span className="muted">
                  {b.description} · {new Date(b.awardedAt).toLocaleDateString('zh-CN')}
                </span>
              </li>
            ))}
          </ul>
        )}

        <h2>积分流水</h2>
        {ledgerDenied || !ledger ? (
          <p className="muted">仅本人或管理员可以查看积分流水。</p>
        ) : ledger.items.length === 0 ? (
          <p className="muted">暂无流水记录。</p>
        ) : (
          <table className="board">
            <thead>
              <tr>
                <th>时间</th>
                <th>原因</th>
                <th>变动</th>
              </tr>
            </thead>
            <tbody>
              {ledger.items.map((e) => (
                <tr key={e.id}>
                  <td>{new Date(e.createdAt).toLocaleString('zh-CN')}</td>
                  <td>{e.reasonLabel}</td>
                  <td className={e.delta >= 0 ? 'delta-up' : 'delta-down'}>
                    {e.delta > 0 ? `+${e.delta}` : e.delta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {ledger && ledger.total > ledger.size && (
          <div className="actions">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              上一页
            </button>
            <span className="muted">
              第 {page} / {Math.ceil(ledger.total / ledger.size)} 页
            </span>
            <button
              disabled={page * ledger.size >= ledger.total}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </div>
        )}
      </section>

      <aside>
        <h3>怎么涨声誉</h3>
        <ul className="plain">
          <li>回答被采纳 +15</li>
          <li>回答被投票、被教师认证</li>
          <li>提问获得有效回答</li>
        </ul>
        <p className="muted">积分可以发起悬赏，悬赏失败全额退回。</p>
      </aside>
    </div>
  );
}