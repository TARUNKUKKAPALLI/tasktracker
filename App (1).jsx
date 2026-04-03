import React, { useState, useEffect, useCallback } from 'react';

const API = 'http://localhost:8002';

const apiFetch = async (path, options = {}) => {
  const token = localStorage.getItem('tt_token');
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Request failed');
  }
  return res.json();
};

// ── Design Tokens ───────────────────────────────────────────────
const C = {
  bg: '#f5f6fa',
  surface: '#ffffff',
  border: '#e5e7eb',
  borderStrong: '#d1d5db',
  text: '#111827',
  textSecondary: '#6b7280',
  textMuted: '#9ca3af',
  accent: '#2563eb',
  accentLight: '#eff6ff',
  accentHover: '#1d4ed8',
  green: '#16a34a',
  greenLight: '#f0fdf4',
  yellow: '#d97706',
  yellowLight: '#fffbeb',
  red: '#dc2626',
  redLight: '#fef2f2',
  purple: '#7c3aed',
  purpleLight: '#f5f3ff',
  sidebar: '#1e293b',
  sidebarText: '#cbd5e1',
  sidebarActive: '#2563eb',
};

const PRIORITY_COLOR = { high: C.red, medium: C.yellow, low: C.green };
const PRIORITY_BG = { high: C.redLight, medium: C.yellowLight, low: C.greenLight };
const STATUS_COLOR = { todo: C.textSecondary, in_progress: C.accent, done: C.green };
const STATUS_BG = { todo: '#f9fafb', in_progress: C.accentLight, done: C.greenLight };
const STATUS_LABEL = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };

const pill = (color, bg) => ({
  display: 'inline-flex', alignItems: 'center',
  padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
  background: bg, color: color, whiteSpace: 'nowrap',
});

const css = {
  page: { minHeight: '100vh', background: C.bg, color: C.text, fontFamily: "'DM Sans', 'Segoe UI', sans-serif", fontSize: 14 },
  surface: { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12 },
  input: {
    width: '100%', padding: '9px 12px', background: C.surface,
    border: `1px solid ${C.border}`, borderRadius: 8, color: C.text,
    fontSize: 14, boxSizing: 'border-box', outline: 'none',
    transition: 'border-color 0.15s',
  },
  btn: {
    background: C.accent, color: '#fff', border: 'none',
    padding: '9px 18px', borderRadius: 8, cursor: 'pointer',
    fontSize: 13, fontWeight: 600, transition: 'background 0.15s',
  },
  btnOutline: {
    background: 'transparent', color: C.text,
    border: `1px solid ${C.border}`, padding: '8px 16px',
    borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500,
  },
  btnGhost: {
    background: 'transparent', color: C.textSecondary,
    border: 'none', padding: '6px 10px',
    borderRadius: 6, cursor: 'pointer', fontSize: 13,
  },
  select: {
    padding: '8px 12px', background: C.surface,
    border: `1px solid ${C.border}`, borderRadius: 8,
    color: C.text, fontSize: 13, cursor: 'pointer', outline: 'none',
  },
  label: { display: 'block', fontSize: 12, fontWeight: 600, color: C.textSecondary, marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 },
  th: { padding: '10px 14px', fontSize: 11, fontWeight: 700, color: C.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'left', borderBottom: `1px solid ${C.border}`, background: '#f9fafb' },
  td: { padding: '12px 14px', borderBottom: `1px solid ${C.border}`, verticalAlign: 'middle' },
};

// ── Sidebar ─────────────────────────────────────────────────────
function Sidebar({ page, onNav, onLogout, userName }) {
  const navItems = [
    { key: 'dashboard', icon: '▦', label: 'Dashboard' },
    { key: 'tasks', icon: '≡', label: 'My Tasks' },
  ];
  return (
    <div style={{ width: 220, minHeight: '100vh', background: C.sidebar, display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
      <div style={{ padding: '20px 20px 16px', borderBottom: `1px solid rgba(255,255,255,0.08)` }}>
        <div style={{ color: '#fff', fontWeight: 800, fontSize: 17, letterSpacing: 0.5, marginBottom: 2 }}>Smart Tasks</div>
        <div style={{ color: '#64748b', fontSize: 11 }}>Task Management</div>
      </div>

      <nav style={{ padding: '12px 10px', flex: 1 }}>
        {navItems.map(({ key, icon, label }) => (
          <button key={key} onClick={() => onNav(key)} style={{
            display: 'flex', alignItems: 'center', gap: 10, width: '100%',
            padding: '9px 12px', borderRadius: 8, border: 'none', cursor: 'pointer',
            marginBottom: 2, textAlign: 'left', fontSize: 13, fontWeight: 500,
            background: page === key ? C.sidebarActive : 'transparent',
            color: page === key ? '#fff' : C.sidebarText,
            transition: 'all 0.15s',
          }}>
            <span style={{ fontSize: 15 }}>{icon}</span> {label}
          </button>
        ))}
      </nav>

      <div style={{ padding: '14px 16px', borderTop: `1px solid rgba(255,255,255,0.08)` }}>
        <div style={{ fontSize: 12, color: '#64748b', marginBottom: 2 }}>Signed in as</div>
        <div style={{ fontSize: 13, color: C.sidebarText, fontWeight: 500, marginBottom: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userName || 'User'}</div>
        <button onClick={onLogout} style={{ ...css.btnGhost, color: '#64748b', fontSize: 12, padding: '6px 0', width: '100%', textAlign: 'left' }}>← Sign out</button>
      </div>
    </div>
  );
}

// ── Dashboard ────────────────────────────────────────────────────
function Dashboard({ stats, tasks, onNav }) {
  if (!stats) return <div style={{ padding: 40, color: C.textMuted, textAlign: 'center' }}>Loading...</div>;

  const recent = [...(tasks || [])].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 5);

  const barData = [
    { label: 'To Do', value: tasks?.filter(t => t.status === 'todo').length || 0, color: C.textSecondary },
    { label: 'In Progress', value: tasks?.filter(t => t.status === 'in_progress').length || 0, color: C.accent },
    { label: 'Done', value: tasks?.filter(t => t.status === 'done').length || 0, color: C.green },
    { label: 'High Pri', value: stats.high_priority || 0, color: C.red },
    { label: 'Overdue', value: stats.overdue || 0, color: C.yellow },
  ];
  const maxBar = Math.max(...barData.map(d => d.value), 1);

  return (
    <div style={{ padding: '28px 32px', flex: 1, overflowY: 'auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>Dashboard</h1>
        <p style={{ color: C.textSecondary, margin: '4px 0 0', fontSize: 13 }}>Overview of your task activity</p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total Tasks', value: stats.total, color: C.text, sub: 'all tasks' },
          { label: 'Completion Rate', value: `${stats.completion_rate}%`, color: C.green, sub: 'completed' },
          { label: 'High Priority', value: stats.high_priority, color: C.red, sub: 'urgent' },
          { label: 'Overdue', value: stats.overdue, color: C.yellow, sub: 'past due' },
        ].map(({ label, value, color, sub }) => (
          <div key={label} style={{ ...css.surface, padding: '18px 20px' }}>
            <div style={{ fontSize: 11, color: C.textSecondary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1, marginBottom: 4 }}>{value}</div>
            <div style={{ fontSize: 11, color: C.textMuted }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Chart + Recent */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Bar Chart */}
        <div style={{ ...css.surface, padding: '20px 24px' }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Task Overview</div>
          <div style={{ fontSize: 12, color: C.textSecondary, marginBottom: 20 }}>Current task distribution</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 120 }}>
            {barData.map(({ label, value, color }) => (
              <div key={label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color }}>{value}</div>
                <div style={{ width: '100%', background: color, borderRadius: '4px 4px 0 0', height: `${(value / maxBar) * 80 + 4}px`, minHeight: 4, transition: 'height 0.3s' }} />
                <div style={{ fontSize: 10, color: C.textMuted, textAlign: 'center' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Tasks */}
        <div style={{ ...css.surface, padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Recent Tasks</div>
            <button onClick={() => onNav('tasks')} style={{ ...css.btnGhost, fontSize: 12, color: C.accent }}>View all →</button>
          </div>
          {recent.length === 0
            ? <div style={{ color: C.textMuted, fontSize: 13, textAlign: 'center', marginTop: 20 }}>No tasks yet</div>
            : recent.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: `1px solid ${C.border}` }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: PRIORITY_COLOR[t.priority], flexShrink: 0 }} />
                <div style={{ flex: 1, fontSize: 13, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                <span style={pill(STATUS_COLOR[t.status], STATUS_BG[t.status])}>{STATUS_LABEL[t.status]}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

// ── Task List Page ───────────────────────────────────────────────
function TaskListPage({ tasks, onNew, onView, onDelete, onStatusChange, filter, setFilter }) {
  const filtered = tasks.filter(t => {
    const s = filter.search?.toLowerCase() || '';
    return (
      (!s || t.title.toLowerCase().includes(s) || (t.description || '').toLowerCase().includes(s)) &&
      (!filter.status || t.status === filter.status) &&
      (!filter.priority || t.priority === filter.priority)
    );
  });

  return (
    <div style={{ padding: '28px 32px', flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>My Tasks</h1>
          <p style={{ color: C.textSecondary, margin: '4px 0 0', fontSize: 13 }}>{filtered.length} tasks</p>
        </div>
        <button style={css.btn} onClick={onNew}>+ New Task</button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 180, maxWidth: 280 }}>
          <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: C.textMuted, fontSize: 14 }}>🔍</span>
          <input style={{ ...css.input, paddingLeft: 32 }} placeholder="Search tasks..." value={filter.search || ''} onChange={e => setFilter({ ...filter, search: e.target.value })} />
        </div>
        <select style={css.select} value={filter.status || ''} onChange={e => setFilter({ ...filter, status: e.target.value })}>
          <option value="">All Status</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <select style={css.select} value={filter.priority || ''} onChange={e => setFilter({ ...filter, priority: e.target.value })}>
          <option value="">All Priority</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        {(filter.search || filter.status || filter.priority) && (
          <button style={css.btnOutline} onClick={() => setFilter({ search: '', status: '', priority: '', category: '' })}>Clear</button>
        )}
      </div>

      {/* Table */}
      <div style={{ ...css.surface, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Task', 'Status', 'Priority', 'Due Date', 'Category', ''].map(h => (
                <th key={h} style={css.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ ...css.td, textAlign: 'center', color: C.textMuted, padding: '40px 0' }}>No tasks found</td></tr>
            ) : filtered.map(t => {
              const isOverdue = t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done';
              return (
                <tr key={t.id} style={{ cursor: 'pointer', transition: 'background 0.1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={css.td}>
                    <div style={{ fontWeight: 600, color: t.status === 'done' ? C.textMuted : C.text, textDecoration: t.status === 'done' ? 'line-through' : 'none', marginBottom: 2 }} onClick={() => onView(t)}>{t.title}</div>
                    {t.description && <div style={{ fontSize: 11, color: C.textMuted }}>{t.description.slice(0, 60)}{t.description.length > 60 ? '…' : ''}</div>}
                  </td>
                  <td style={css.td}>
                    <span style={pill(STATUS_COLOR[t.status], STATUS_BG[t.status])}>{STATUS_LABEL[t.status]}</span>
                  </td>
                  <td style={css.td}>
                    <span style={pill(PRIORITY_COLOR[t.priority], PRIORITY_BG[t.priority])}>{t.priority}</span>
                  </td>
                  <td style={css.td}>
                    {t.due_date
                      ? <span style={{ fontSize: 12, color: isOverdue ? C.red : C.textSecondary, fontWeight: isOverdue ? 600 : 400 }}>
                          {isOverdue ? '⚠ ' : ''}{new Date(t.due_date).toLocaleDateString()}
                        </span>
                      : <span style={{ color: C.textMuted, fontSize: 12 }}>—</span>}
                  </td>
                  <td style={css.td}>
                    {t.category ? <span style={pill(C.purple, C.purpleLight)}>{t.category}</span> : <span style={{ color: C.textMuted, fontSize: 12 }}>—</span>}
                  </td>
                  <td style={{ ...css.td, textAlign: 'right' }}>
                    <button style={{ ...css.btnGhost, fontSize: 12, marginRight: 2 }} onClick={() => onView(t)}>View</button>
                    <button style={{ ...css.btnGhost, fontSize: 12, color: C.red }} onClick={() => onDelete(t.id)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Task Details Page ────────────────────────────────────────────
function TaskDetailsPage({ task, onBack, onEdit, onDelete, onStatusChange }) {
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';

  return (
    <div style={{ padding: '28px 32px', flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={onBack} style={{ ...css.btnGhost, color: C.textSecondary, fontSize: 13, padding: '6px 12px', border: `1px solid ${C.border}`, borderRadius: 8 }}>← Back</button>
        <div style={{ flex: 1 }} />
        <button onClick={() => onEdit(task)} style={css.btnOutline}>Edit Task</button>
        <button onClick={() => { onDelete(task.id); onBack(); }} style={{ ...css.btn, background: C.red }}>Delete</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
        {/* Main */}
        <div>
          <div style={{ ...css.surface, padding: '24px 28px', marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <span style={pill(PRIORITY_COLOR[task.priority], PRIORITY_BG[task.priority])}>{task.priority} priority</span>
              <span style={pill(STATUS_COLOR[task.status], STATUS_BG[task.status])}>{STATUS_LABEL[task.status]}</span>
              {task.category && <span style={pill(C.purple, C.purpleLight)}>{task.category}</span>}
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: '0 0 12px' }}>{task.title}</h2>

            <div style={{ fontSize: 12, fontWeight: 600, color: C.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Description</div>
            <div style={{ fontSize: 14, color: task.description ? C.text : C.textMuted, lineHeight: 1.7 }}>
              {task.description || 'No description provided.'}
            </div>

            {task.ai_summary && (
              <div style={{ marginTop: 16, background: C.purpleLight, border: `1px solid ${C.purple}22`, borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.purple, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>✨ AI Summary</div>
                <div style={{ fontSize: 13, color: C.text }}>{task.ai_summary}</div>
              </div>
            )}
          </div>

          {/* Status flow */}
          <div style={{ ...css.surface, padding: '20px 24px' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 14 }}>Update Status</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {['todo', 'in_progress', 'done'].map(s => (
                <button key={s} onClick={() => onStatusChange(task.id, s)} style={{
                  flex: 1, padding: '10px', borderRadius: 8, cursor: 'pointer',
                  border: task.status === s ? `2px solid ${STATUS_COLOR[s]}` : `1px solid ${C.border}`,
                  background: task.status === s ? STATUS_BG[s] : C.surface,
                  color: task.status === s ? STATUS_COLOR[s] : C.textSecondary,
                  fontWeight: task.status === s ? 700 : 500,
                  fontSize: 12, transition: 'all 0.15s',
                }}>{STATUS_LABEL[s]}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Meta */}
        <div>
          <div style={{ ...css.surface, padding: '20px 24px', marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 16 }}>Task Details</div>
            {[
              { label: 'Due Date', value: task.due_date ? new Date(task.due_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—', warn: isOverdue },
              { label: 'Priority', value: task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : '—' },
              { label: 'Status', value: STATUS_LABEL[task.status] },
              { label: 'Category', value: task.category || '—' },
            ].map(({ label, value, warn }) => (
              <div key={label} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 3 }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: warn ? C.red : C.text }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Task Form Modal ──────────────────────────────────────────────
function TaskFormModal({ task, onSave, onCancel }) {
  const [form, setForm] = useState(task || { title: '', description: '', status: 'todo', priority: 'medium', category: '', due_date: '' });
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiSummary, setAiSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const suggestPriority = async () => {
    if (!form.title) return;
    setLoading(true);
    try {
      const res = await apiFetch('/ai/suggest-priority', { method: 'POST', body: JSON.stringify({ title: form.title, description: form.description }) });
      setAiSuggestion(res);
    } catch (e) {}
    setLoading(false);
  };

  const summarize = async () => {
    if (!form.description || form.description.length < 50) return;
    setLoading(true);
    try {
      const res = await apiFetch('/ai/summarize', { method: 'POST', body: JSON.stringify({ title: form.title, description: form.description }) });
      setAiSummary(res.summary);
    } catch (e) {}
    setLoading(false);
  };

  const save = () => {
    if (!form.title.trim()) { setError('Title is required'); return; }
    onSave({ ...form, ai_summary: aiSummary || form.ai_summary });
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ ...css.surface, width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', padding: '28px 32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>{task ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onCancel} style={{ ...css.btnGhost, fontSize: 18, lineHeight: 1 }}>×</button>
        </div>

        <label style={css.label}>Title *</label>
        <input style={{ ...css.input, marginBottom: 14 }} placeholder="What needs to be done?" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />

        <label style={css.label}>Description</label>
        <textarea style={{ ...css.input, height: 90, resize: 'vertical', marginBottom: 14 }} placeholder="Add details..." value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />

        {/* AI actions */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button style={{ ...css.btnOutline, fontSize: 12 }} onClick={suggestPriority} disabled={loading || !form.title}>
            {loading ? '…' : '🤖 Suggest Priority'}
          </button>
          {(form.description?.length || 0) > 50 && (
            <button style={{ ...css.btnOutline, fontSize: 12 }} onClick={summarize} disabled={loading}>
              {loading ? '…' : '✨ Summarize'}
            </button>
          )}
        </div>

        {aiSuggestion && (
          <div style={{ background: C.accentLight, border: `1px solid ${C.accent}33`, borderRadius: 8, padding: '12px 14px', marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>AI Priority Suggestion</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={pill(PRIORITY_COLOR[aiSuggestion.suggested_priority], PRIORITY_BG[aiSuggestion.suggested_priority])}>{aiSuggestion.suggested_priority}</span>
              <span style={{ fontSize: 12, color: C.textSecondary }}>{Math.round(aiSuggestion.confidence * 100)}% confidence</span>
              <button style={{ ...css.btn, fontSize: 11, padding: '4px 12px', marginLeft: 'auto' }} onClick={() => setForm({ ...form, priority: aiSuggestion.suggested_priority })}>Apply</button>
            </div>
            {aiSuggestion.reasons?.map((r, i) => <div key={i} style={{ fontSize: 11, color: C.textSecondary, marginTop: 4 }}>• {r}</div>)}
          </div>
        )}

        {aiSummary && (
          <div style={{ background: C.purpleLight, border: `1px solid ${C.purple}33`, borderRadius: 8, padding: '12px 14px', marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.purple, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>AI Summary</div>
            <div style={{ fontSize: 13, color: C.text }}>{aiSummary}</div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <label style={css.label}>Status</label>
            <select style={{ ...css.select, width: '100%' }} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label style={css.label}>Priority</label>
            <select style={{ ...css.select, width: '100%' }} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label style={css.label}>Category</label>
            <input style={{ ...css.input, marginBottom: 0 }} placeholder="e.g. Design, Dev…" value={form.category || ''} onChange={e => setForm({ ...form, category: e.target.value })} />
          </div>
          <div>
            <label style={css.label}>Due Date</label>
            <input style={{ ...css.input, marginBottom: 0 }} type="datetime-local" value={form.due_date ? form.due_date.slice(0, 16) : ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
          </div>
        </div>

        {error && <div style={{ color: C.red, fontSize: 12, marginBottom: 10 }}>{error}</div>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button style={css.btnOutline} onClick={onCancel}>Cancel</button>
          <button style={css.btn} onClick={save}>{task ? 'Save Changes' : 'Create Task'}</button>
        </div>
      </div>
    </div>
  );
}

// ── Auth Page ────────────────────────────────────────────────────
function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(''); setLoading(true);
    try {
      if (mode === 'register') {
        await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(form) });
      }
      const fd = new URLSearchParams({ username: form.email, password: form.password });
      const res = await fetch(`${API}/auth/login`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Invalid credentials');
      const { access_token } = await res.json();
      localStorage.setItem('tt_token', access_token);
      onLogin();
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const handleKey = (e) => { if (e.key === 'Enter') submit(); };

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: "'DM Sans', 'Segoe UI', sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 780, display: 'grid', gridTemplateColumns: '1fr 1fr', ...css.surface, overflow: 'hidden', minHeight: 480 }}>
        {/* Left — Login */}
        <div style={{ padding: '40px 36px', borderRight: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.text, marginBottom: 4 }}>Smart Tasks</div>
          <div style={{ fontSize: 13, color: C.textSecondary, marginBottom: 32 }}>Sign in to your account</div>

          <label style={css.label}>Email</label>
          <input style={{ ...css.input, marginBottom: 14 }} placeholder="you@example.com" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} onKeyDown={handleKey} />

          <label style={css.label}>Password</label>
          <input style={{ ...css.input, marginBottom: 6 }} placeholder="••••••••" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} onKeyDown={handleKey} />

          {error && mode === 'login' && <div style={{ color: C.red, fontSize: 12, marginBottom: 10 }}>{error}</div>}

          <button style={{ ...css.btn, width: '100%', marginTop: 10, padding: '11px', fontSize: 14 }} onClick={() => { setMode('login'); submit(); }} disabled={loading}>
            {loading && mode === 'login' ? 'Signing in…' : 'Log In'}
          </button>
        </div>

        {/* Right — Sign Up */}
        <div style={{ padding: '40px 36px', background: '#f8fafc' }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 4 }}>New Here?</div>
          <div style={{ fontSize: 13, color: C.textSecondary, marginBottom: 28 }}>Create a free account</div>

          <label style={css.label}>Full Name</label>
          <input style={{ ...css.input, marginBottom: 14, background: C.surface }} placeholder="Your name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />

          <label style={css.label}>Email</label>
          <input style={{ ...css.input, marginBottom: 14, background: C.surface }} placeholder="you@example.com" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />

          <label style={css.label}>Password</label>
          <input style={{ ...css.input, marginBottom: 6, background: C.surface }} placeholder="Choose a password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />

          {error && mode === 'register' && <div style={{ color: C.red, fontSize: 12, marginBottom: 10 }}>{error}</div>}

          <button style={{ ...css.btn, width: '100%', marginTop: 10, padding: '11px', fontSize: 14, background: C.sidebar }} onClick={() => { setMode('register'); submit(); }} disabled={loading}>
            {loading && mode === 'register' ? 'Creating…' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main App ─────────────────────────────────────────────────────
export default function App() {
  const [authed, setAuthed] = useState(!!localStorage.getItem('tt_token'));
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [filter, setFilter] = useState({ status: '', priority: '', category: '', search: '' });

  const load = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([apiFetch('/tasks'), apiFetch('/dashboard/stats')]);
      setTasks(t);
      setStats(s);
    } catch (e) {}
  }, []);

  useEffect(() => { if (authed) load(); }, [authed, load]);

  const saveTask = async (data) => {
    try {
      if (editTask) {
        const updated = await apiFetch(`/tasks/${editTask.id}`, { method: 'PUT', body: JSON.stringify(data) });
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        if (selectedTask?.id === updated.id) setSelectedTask(updated);
      } else {
        const created = await apiFetch('/tasks', { method: 'POST', body: JSON.stringify(data) });
        setTasks(prev => [created, ...prev]);
      }
      setShowForm(false); setEditTask(null);
      apiFetch('/dashboard/stats').then(setStats).catch(() => {});
    } catch (e) {}
  };

  const deleteTask = async (id) => {
    try {
      await apiFetch(`/tasks/${id}`, { method: 'DELETE' });
      setTasks(prev => prev.filter(t => t.id !== id));
      apiFetch('/dashboard/stats').then(setStats).catch(() => {});
    } catch (e) {}
  };

  const changeStatus = async (id, status) => {
    try {
      const updated = await apiFetch(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      setTasks(prev => prev.map(t => t.id === id ? updated : t));
      if (selectedTask?.id === id) setSelectedTask(updated);
      apiFetch('/dashboard/stats').then(setStats).catch(() => {});
    } catch (e) {}
  };

  if (!authed) return <AuthPage onLogin={() => setAuthed(true)} />;

  const openNew = () => { setEditTask(null); setShowForm(true); };
  const openEdit = (task) => { setEditTask(task); setShowForm(true); };
  const openView = (task) => { setSelectedTask(task); setPage('detail'); };

  return (
    <div style={{ ...css.page, display: 'flex', minHeight: '100vh' }}>
      <Sidebar
        page={page === 'detail' ? 'tasks' : page}
        onNav={p => { setPage(p); setSelectedTask(null); }}
        onLogout={() => { localStorage.removeItem('tt_token'); setAuthed(false); }}
        userName={null}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        {page === 'dashboard' && (
          <Dashboard stats={stats} tasks={tasks} onNav={setPage} />
        )}
        {page === 'tasks' && (
          <TaskListPage
            tasks={tasks}
            filter={filter}
            setFilter={setFilter}
            onNew={openNew}
            onView={openView}
            onDelete={deleteTask}
            onStatusChange={changeStatus}
          />
        )}
        {page === 'detail' && selectedTask && (
          <TaskDetailsPage
            task={selectedTask}
            onBack={() => setPage('tasks')}
            onEdit={openEdit}
            onDelete={deleteTask}
            onStatusChange={changeStatus}
          />
        )}
      </div>

      {showForm && (
        <TaskFormModal
          task={editTask}
          onSave={saveTask}
          onCancel={() => { setShowForm(false); setEditTask(null); }}
        />
      )}
    </div>
  );
}
