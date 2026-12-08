import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import type { Course, CourseMember } from '../types';

const ROLES = ['STUDENT', 'TA', 'TEACHER'] as const;

export function CoursesPage() {
  const { me } = useAuth();
  const [all, setAll] = useState<Course[]>([]);
  const [mine, setMine] = useState<Course[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [members, setMembers] = useState<CourseMember[]>([]);
  const [form, setForm] = useState({ code: '', name: '', term: '' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .courses()
      .then(setAll)
      .catch((e) => setError((e as Error).message));
    if (me) {
      api
        .myCourses()
        .then(setMine)
        .catch(() => undefined);
    }
  }, [me]);

  useEffect(() => {
    load();
  }, [load]);

  const joined = new Set(mine.map((c) => c.id));
  const canCreate = me?.role === 'TEACHER' || me?.role === 'ADMIN';

  const toggleMembers = (courseId: number) => {
    if (openId === courseId) {
      setOpenId(null);
      setMembers([]);
      return;
    }
    setOpenId(courseId);
    api
      .courseMembers(courseId)
      .then(setMembers)
      .catch((e) => setError((e as Error).message));
  };

  const join = (courseId: number) =>
    api
      .joinCourse(courseId)
      .then(load)
      .catch((e) => setError((e as Error).message));

  const create = () =>
    api
      .createCourse(form)
      .then(() => {
        setCreating(false);
        setForm({ code: '', name: '', term: '' });
        load();
      })
      .catch((e) => setError((e as Error).message));

  const changeRole = (courseId: number, userId: number, role: string) =>
    api
      .assignRole(courseId, userId, role)
      .then(() =>
        api.courseMembers(courseId).then(setMembers),
      )
      .catch((e) => setError((e as Error).message));

  return (
    <div className="form-page">
      <div className="toolbar">
        <h1>课程</h1>
        {canCreate && (
          <button className="primary" onClick={() => setCreating((v) => !v)}>
            新建课程
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {creating && (
        <section className="answer-form">
          <h3>新建课程</h3>
          <label>
            课程代码
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          </label>
          <label>
            课程名称
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>
            学期（如 2026-2027-1）
            <input value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} />
          </label>
          <div className="actions">
            <button className="primary" onClick={create}>
              保存
            </button>
            <button onClick={() => setCreating(false)}>取消</button>
          </div>
        </section>
      )}

      <h2>我加入的课程</h2>
      {mine.length === 0 ? (
        <p className="muted">还没有加入课程，从下面的列表选择一门。</p>
      ) : (
        <ul className="qlist">
          {mine.map((c) => (
            <li key={c.id}>
              <div className="stats">
                <span>{c.myRole ?? 'STUDENT'}</span>
              </div>
              <div className="qmain">
                <span className="qtitle">
                  {c.code} {c.name}
                </span>
                <p className="excerpt">
                  {c.term} · 教师 {c.teacherName}
                </p>
                <button className="link" onClick={() => toggleMembers(c.id)}>
                  {openId === c.id ? '收起成员' : '课程成员'}
                </button>
                <Link className="link" to={`/?courseId=${c.id}`}>
                  课程问题
                </Link>
                {openId === c.id && (
                  <table className="board">
                    <thead>
                      <tr>
                        <th>成员</th>
                        <th>课程角色</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.userId}>
                          <td>{m.displayName}</td>
                          <td>
                            {c.teacherId === me?.id || me?.role === 'ADMIN' ? (
                              <select
                                value={m.role}
                                onChange={(e) => changeRole(c.id, m.userId, e.target.value)}
                              >
                                {ROLES.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              m.role
                            )}
                          </td>
                        </tr>
                      ))}
                      {members.length === 0 && (
                        <tr>
                          <td colSpan={2} className="muted">
                            暂无成员
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2>全部课程</h2>
      <ul className="qlist">
        {all.map((c) => (
          <li key={c.id}>
            <div className="stats">
              <span>{c.term}</span>
            </div>
            <div className="qmain">
              <span className="qtitle">
                {c.code} {c.name}
              </span>
              <p className="excerpt">教师 {c.teacherName}</p>
              <Link className="link" to={`/?courseId=${c.id}`}>
                课程问题
              </Link>
              {me &&
                (joined.has(c.id) ? (
                  <span className="muted">已加入</span>
                ) : (
                  <button onClick={() => join(c.id)}>加入课程</button>
                ))}
            </div>
          </li>
        ))}
        {all.length === 0 && <li className="muted">暂无课程。</li>}
      </ul>
    </div>
  );
}