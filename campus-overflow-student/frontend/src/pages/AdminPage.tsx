import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import type { AdminUser, ReputationMismatch, Role } from '../types';

const ROLE_LABEL: Record<Role, string> = {
  STUDENT: '学生',
  TA: '助教',
  TEACHER: '教师',
  ADMIN: '管理员',
};

export function AdminPage() {
  const { me } = useAuth();
  const [verified, setVerified] = useState(false);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [mismatches, setMismatches] = useState<ReputationMismatch[]>([]);
  const [mismatchLoaded, setMismatchLoaded] = useState(false);
  const [form, setForm] = useState({
    username: '',
    displayName: '',
    email: '',
    password: '',
    role: 'TEACHER' as Role,
    college: '',
  });

  const load = useCallback(
    () =>
      api
        .adminUsers(verified, page)
        .then((p) => {
          setUsers(p.items);
          setTotal(p.total);
        })
        .catch((e) => setError(e.message)),
    [verified, page],
  );

  useEffect(() => {
    load();
  }, [load]);

  const loadMismatches = useCallback(() => {
    api
      .reputationMismatches()
      .then(setMismatches)
      .catch((e) => setError(e.message))
      .finally(() => setMismatchLoaded(true));
  }, []);

  useEffect(() => {
    loadMismatches();
  }, [loadMismatches]);

  const switchTab = (v: boolean) => {
    setVerified(v);
    setPage(1);
  };

  if (me && me.role !== 'ADMIN') return <p className="muted">仅管理员可访问后台。</p>;

  const submitCreate = () =>
    api
      .createStaff(form)
      .then(() => {
        setForm({ username: '', displayName: '', email: '', password: '', role: 'TEACHER', college: '' });
        setError('');
        load();
      })
      .catch((e) => setError(e.message));

  return (
    <div className="form-page">
      <div className="toolbar">
        <h1>管理后台</h1>
        <div className="tabs">
          <button className={verified ? '' : 'active'} onClick={() => switchTab(false)}>
            待认证
          </button>
          <button className={verified ? 'active' : ''} onClick={() => switchTab(true)}>
            已认证
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <table className="board">
        <thead>
          <tr>
            <th>账号</th>
            <th>昵称</th>
            <th>角色</th>
            <th>学院</th>
            <th>认证</th>
            <th>注册时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.maskedUsername}</td>
              <td>{u.displayName}</td>
              <td>{ROLE_LABEL[u.role]}</td>
              <td>{u.college || '—'}</td>
              <td>{u.verified ? '✔ 已认证' : '未认证'}</td>
              <td>{new Date(u.createdAt).toLocaleDateString('zh-CN')}</td>
              <td className="actions">
                {!u.verified && (
                  <button onClick={() => api.verifyUser(u.id).then(load)}>通过认证</button>
                )}
                <select
                  value={u.role}
                  onChange={(e) =>
                    api.changeRole(u.id, e.target.value as Role).then(load)
                  }
                >
                  {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td colSpan={7} className="muted">
                暂无用户。
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="pager">
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          上一页
        </button>
        <span>
          第 {page} 页 / 共 {Math.max(1, Math.ceil(total / 20))} 页
        </span>
        <button disabled={users.length < 20} onClick={() => setPage((p) => p + 1)}>
          下一页
        </button>
      </div>

      <section className="answer-form">
        <div className="toolbar">
          <h3>声誉对账</h3>
          <button onClick={loadMismatches}>重新执行对账</button>
        </div>
        {!mismatchLoaded ? (
          <p className="muted">对账中…</p>
        ) : mismatches.length === 0 ? (
          <p className="muted">账户声誉与积分流水一致，无差额。</p>
        ) : (
          <table className="board">
            <thead>
              <tr>
                <th>用户</th>
                <th>账户声誉</th>
                <th>流水合计</th>
                <th>差额</th>
              </tr>
            </thead>
            <tbody>
              {mismatches.map((m) => (
                <tr key={m.userId}>
                  <td>#{m.userId}</td>
                  <td>{m.accountReputation}</td>
                  <td>{m.ledgerSum}</td>
                  <td>{m.accountReputation - m.ledgerSum}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="answer-form">
        <h3>新建教职工账号</h3>
        <label>
          登录账号
          <input
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </label>
        <label>
          昵称
          <input
            value={form.displayName}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })}
          />
        </label>
        <label>
          邮箱
          <input
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label>
          初始密码
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        <label>
          角色
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </label>
        <label>
          学院
          <input
            value={form.college}
            onChange={(e) => setForm({ ...form, college: e.target.value })}
          />
        </label>
        <div className="actions">
          <button className="primary" onClick={submitCreate}>
            创建账号
          </button>
        </div>
      </section>
    </div>
  );
}
