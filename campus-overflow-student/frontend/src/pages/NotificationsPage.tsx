import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { Notification } from '../types';

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const navigate = useNavigate();

  const load = () =>
    api
      .notifications()
      .then((p) => setItems(p.items))
      .catch(() => undefined);

  useEffect(() => {
    load();
  }, []);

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

  return (
    <div className="form-page">
      <div className="toolbar">
        <h1>通知</h1>
        <button onClick={() => api.readAll().then(load)}>全部标记为已读</button>
      </div>
      <ul className="plain">
        {items.map((n) => (
          <li key={n.id} className={n.read ? 'muted' : ''}>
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
    </div>
  );
}