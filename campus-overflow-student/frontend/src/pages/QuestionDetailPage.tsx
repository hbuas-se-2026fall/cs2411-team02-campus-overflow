import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import type { Answer, Bounty, Comment, QuestionDetail } from '../types';
import { BountyBadge, BountyDialog } from './BountyDialog';

export function QuestionDetailPage() {
  const { id } = useParams();
  const questionId = Number(id);
  const { me } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState<QuestionDetail | null>(null);
  const [related, setRelated] = useState<{ id: number; title: string }[]>([]);
  const [bounty, setBounty] = useState<Bounty | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [bountyOpen, setBountyOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editingAnswerId, setEditingAnswerId] = useState<number | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');

  const load = useCallback(() => {
    api
      .question(questionId)
      .then(setQ)
      .catch((e) => setError(e.message));
  }, [questionId]);

  const loadBounty = useCallback(() => {
    // 无悬赏时后端返回 204，此时清空显示
    api
      .bountyLatest(questionId)
      .then((b) => setBounty(b ?? null))
      .catch(() => setBounty(null));
  }, [questionId]);

  useEffect(() => {
    load();
    loadBounty();
    api
      .related(questionId)
      .then(setRelated)
      .catch(() => undefined);
  }, [load, loadBounty, questionId]);

  const act = (fn: () => Promise<unknown>) =>
    fn()
      .then(() => {
        load();
        loadBounty();
      })
      .catch((e) => setError(e.message));

  if (!q) return <p className="muted">{error || '加载中…'}</p>;

  const canManage = q.permissions.canManage;

  const startEdit = () => {
    setEditTitle(q.title);
    setEditBody(q.body);
    setEditTags(q.tags.join(' '));
    setEditing(true);
  };

  const saveEdit = () =>
    act(() =>
      api.updateQuestion(q.id, {
        courseId: q.course?.id,
        title: editTitle,
        body: editBody,
        tags: editTags.split(/[,，\s]+/).filter(Boolean),
      }),
    ).then(() => setEditing(false));

  const removeQuestion = () => {
    if (!window.confirm('删除后问题和它的回答都将不可见，确定删除？')) return;
    api
      .deleteQuestion(q.id)
      .then(() => navigate('/'))
      .catch((e) => setError(e.message));
  };

  const startEditAnswer = (a: Answer) => {
    setEditingAnswerId(a.id);
    setAnswerDraft(a.body);
  };

  const saveAnswer = (answerId: number) =>
    act(() => api.updateAnswer(answerId, answerDraft)).then(() => setEditingAnswerId(null));

  const removeAnswer = (answerId: number) => {
    if (!window.confirm('确定删除这条回答？')) return;
    act(() => api.deleteAnswer(answerId));
  };

  return (
    <div className="layout">
      <article>
        {editing ? (
          <section className="answer-form">
            <h2>编辑问题</h2>
            <label>
              标题
              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            </label>
            <label>
              正文（Markdown）
              <textarea rows={12} value={editBody} onChange={(e) => setEditBody(e.target.value)} />
            </label>
            <label>
              标签（用空格或逗号分隔）
              <input value={editTags} onChange={(e) => setEditTags(e.target.value)} />
            </label>
            <div className="actions">
              <button className="primary" onClick={saveEdit}>
                保存
              </button>
              <button onClick={() => setEditing(false)}>取消</button>
            </div>
          </section>
        ) : (
          <>
            <h1>{q.title}</h1>
            <p className="muted">
              <Link className="user-link" to={`/users/${q.author.id}`}>
                {q.author.displayName}
              </Link>{' '}
              · {new Date(q.createdAt).toLocaleString('zh-CN')} · {q.viewCount} 次浏览
              {q.course && <> · 课程 {q.course.name}</>}
              {bounty && bounty.status === 'OPEN' && <BountyBadge bounty={bounty} />}
            </p>
            {(q.permissions.canEdit || q.permissions.canDelete) && (
              <div className="actions">
                {q.permissions.canEdit && (
                  <button className="link" onClick={startEdit}>
                    编辑问题
                  </button>
                )}
                {q.permissions.canDelete && (
                  <button className="link danger" onClick={removeQuestion}>
                    删除问题
                  </button>
                )}
              </div>
            )}
          </>
        )}

        <div className="post">
          <div className="votebox">
            <button
              disabled={!me}
              onClick={() => act(() => api.vote('QUESTION', q.id, q.myVote === 1 ? 0 : 1))}
            >
              ▲
            </button>
            <b>{q.score}</b>
            <button
              disabled={!me}
              onClick={() => act(() => api.vote('QUESTION', q.id, q.myVote === -1 ? 0 : -1))}
            >
              ▼
            </button>
          </div>
          <div className="body">
            {/* 正文由后端渲染并经 commonmark + OWASP Sanitizer 双重净化 */}
            <div dangerouslySetInnerHTML={{ __html: q.bodyHtml }} />
            <div className="tagrow">
              {q.tags.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
            <CommentList
              comments={q.comments}
              targetType="QUESTION"
              targetId={q.id}
              onDone={load}
              canComment={!!me}
            />
            {canManage && (
              <button
                className="link"
                onClick={() => setBountyOpen(true)}
                disabled={bounty?.status === 'OPEN'}
              >
                发起悬赏
              </button>
            )}
            {bountyOpen && (
              <BountyDialog
                onClose={() => setBountyOpen(false)}
                onSubmit={(points, days) => act(() => api.bounty(q.id, points, days))}
              />
            )}
          </div>
        </div>

        <h2>{q.answerCount} 个回答</h2>
        {q.answers.map((a) => (
          <div
            className={`post ${q.acceptedAnswerId === a.id ? 'is-accepted' : ''}`}
            key={a.id}
            id={`answer-${a.id}`}
          >
            <div className="votebox">
              <button
                disabled={!me}
                onClick={() => act(() => api.vote('ANSWER', a.id, a.myVote === 1 ? 0 : 1))}
              >
                ▲
              </button>
              <b>{a.score}</b>
              <button
                disabled={!me}
                onClick={() => act(() => api.vote('ANSWER', a.id, a.myVote === -1 ? 0 : -1))}
              >
                ▼
              </button>
              {q.acceptedAnswerId === a.id && (
                <span className="check-mark" title="已采纳">
                  ✔
                </span>
              )}
            </div>
            <div className="body">
              {editingAnswerId === a.id ? (
                <div className="answer-form">
                  <textarea
                    rows={8}
                    value={answerDraft}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                  />
                  <div className="actions">
                    <button className="primary" onClick={() => saveAnswer(a.id)}>
                      保存
                    </button>
                    <button onClick={() => setEditingAnswerId(null)}>取消</button>
                  </div>
                </div>
              ) : (
                <div dangerouslySetInnerHTML={{ __html: a.bodyHtml }} />
              )}
              <p className="muted">
                <Link className="user-link" to={`/users/${a.author.id}`}>
                  {a.author.displayName}
                </Link>
                {a.endorsedBy && <span className="endorsed">教师认证 · {a.endorsedBy.displayName}</span>}·{' '}
                {new Date(a.createdAt).toLocaleString('zh-CN')}
              </p>
              <div className="actions">
                {q.permissions.canAccept && !q.acceptedAnswerId && (
                  <button onClick={() => act(() => api.accept(q.id, a.id))}>采纳此回答</button>
                )}
                {canManage && !a.endorsedBy && (
                  <button onClick={() => act(() => api.endorse(a.id))}>教师认证</button>
                )}
                {a.canEdit && editingAnswerId !== a.id && (
                  <>
                    <button className="link" onClick={() => startEditAnswer(a)}>
                      编辑回答
                    </button>
                    <button className="link danger" onClick={() => removeAnswer(a.id)}>
                      删除回答
                    </button>
                  </>
                )}
              </div>
              <CommentList
                comments={a.comments}
                targetType="ANSWER"
                targetId={a.id}
                onDone={load}
                canComment={!!me}
              />
            </div>
          </div>
        ))}

        {me ? (
          <section className="answer-form">
            <h3>写回答</h3>
            <textarea
              rows={8}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="支持 Markdown，代码请使用 ``` 包裹"
            />
            <button
              className="primary"
              onClick={() =>
                act(async () => {
                  await api.answer(q.id, draft);
                  setDraft('');
                })
              }
            >
              提交回答
            </button>
          </section>
        ) : (
          <p className="muted">
            <Link to="/login">登录</Link>后可以回答与投票。
          </p>
        )}
        {error && <p className="error">{error}</p>}
      </article>

      <aside>
        <h3>相关问题</h3>
        <ul className="plain">
          {related.map((r) => (
            <li key={r.id}>
              <Link to={`/questions/${r.id}`}>{r.title}</Link>
            </li>
          ))}
          {related.length === 0 && <li className="muted">暂无</li>}
        </ul>
      </aside>
    </div>
  );
}

function CommentList({
  comments,
  targetType,
  targetId,
  onDone,
  canComment,
}: {
  comments: Comment[];
  targetType: 'QUESTION' | 'ANSWER';
  targetId: number;
  onDone: () => void;
  canComment: boolean;
}) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const roots = comments.filter((c) => !c.parentId);
  return (
    <div className="comments">
      {roots.map((c) => (
        <CommentItem
          key={c.id}
          comment={c}
          all={comments}
          targetType={targetType}
          targetId={targetId}
          onDone={onDone}
          canComment={canComment}
          depth={0}
        />
      ))}
      {canComment &&
        (open ? (
          <div className="comment-form">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="评论，可用 @昵称 提醒他人"
            />
            <button
              onClick={() =>
                api.comment(targetType, targetId, text).then(() => {
                  setText('');
                  setOpen(false);
                  onDone();
                })
              }
            >
              发表
            </button>
          </div>
        ) : (
          <button className="link" onClick={() => setOpen(true)}>
            添加评论
          </button>
        ))}
    </div>
  );
}

function CommentItem({
  comment,
  all,
  targetType,
  targetId,
  onDone,
  canComment,
  depth,
}: {
  comment: Comment;
  all: Comment[];
  targetType: 'QUESTION' | 'ANSWER';
  targetId: number;
  onDone: () => void;
  canComment: boolean;
  depth: number;
}) {
  const [replyTo, setReplyTo] = useState(false);
  const [reply, setReply] = useState('');
  const children = all.filter((c) => c.parentId === comment.id);
  return (
    <div className="comment" style={{ marginLeft: `${depth * 20}px` }}>
      <span>{comment.body}</span>
      <span className="muted"> — {comment.author.displayName}</span>
      {canComment && (
        <button className="link" onClick={() => setReplyTo((v) => !v)}>
          回复
        </button>
      )}
      {replyTo && (
        <div className="comment-form">
          <input
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={`回复 ${comment.author.displayName}`}
          />
          <button
            onClick={() =>
              api.comment(targetType, targetId, reply, comment.id).then(() => {
                setReply('');
                setReplyTo(false);
                onDone();
              })
            }
          >
            回复
          </button>
        </div>
      )}
      {children.map((child) => (
        <CommentItem
          key={child.id}
          comment={child}
          all={all}
          targetType={targetType}
          targetId={targetId}
          onDone={onDone}
          canComment={canComment}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}