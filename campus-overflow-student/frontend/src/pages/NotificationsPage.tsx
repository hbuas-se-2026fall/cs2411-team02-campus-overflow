import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { Notification } from '../types';

const SIZE = 20;

const TYPE_LABEL: Record<string, string> = {
  ANSWER_RECEIVED: '新回答',
  ANSWER_ACCEPTED: '回答被采纳',
  ANSWER_ENDORSED: '回答被认证',
  MENTIONED: '被提及',
  BOUNTY_AWARDED: '悬赏获奖',
  BADGE_AWARDED: '获得徽章',
};

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const navigate = useNavigate();

  const load = useCallback(
    () =>
      api
        .notifications(page)
        .then((p) => {
          setItems(p.items);
          setTotal(p.total);
        })
        .catch(() => undefined),
    [page],
  );

  useEffect(() => {
    load();
  }, [load]);

  const open = (n: Notification) => {
    const go = () => {
      if (n.link) navigate(n.link);
    };
    if (n.read) {
      go();
      return;
    }
    api
      .readNotification(n.id)
      .then(() => {
        setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
        go();
      })
      .catch(() => go());
  };

  const markOne = (n: Notification) =>
    api
      .readNotification(n.id)
      .then(() => setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x))))
      .catch(() => undefined);

  const pages = Math.max(1, Math.ceil(total / SIZE));

  return (
    <div className="form-page">
      <div className="toolbar">
        <h1>通知</h1>
        <button onClick={() => api.readAll().then(() => load())}>全部标记为已读</button>
      </div>
      <ul className="plain">
        {items.map((n) => (
          <li key={n.id} className={n.read ? 'muted' : ''}>
            <span className="tag">{TYPE_LABEL[n.type] ?? n.type}</span>{' '}
            <button className="link" onClick={() => open(n)}>
              {n.title}
            </button>
            <span className="muted"> · {new Date(n.createdAt).toLocaleString('zh-CN')}</span>
            {!n.read && (
              <button className="link" onClick={() => markOne(n)}>
                标记已读
              </button>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="muted">暂时没有通知。</li>}
      </ul>
      {pages > 1 && (
        <div className="pager">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            上一页
          </button>
          <span>
            第 {page} / {pages} 页
          </span>
          <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            下一页
          </button>
        </div>
      )}
    </div>
  );
}
