const state = {
  user: null,
  officers: [],
  gangs: [],
  suspects: [],
  reports: [],
  evidence: [],
  photos: [],
  members: [],
  currentView: 'reports',
  reportFilters: { q: '', status: '' },
  photoFilters: { q: '', source: '' },
  reportFormNewPhotos: [],
  reportFormExistingPhotos: [],
  reportFormRemovedPhotoIds: [],
  evFormNewPhotos: [],
  evFormExistingPhotos: [],
  evFormRemovedPhotoIds: [],
};

const RANK_CLASS = {
  Commander: 'rank-4',
  Supervisor: 'rank-3',
  'Deputy Supervisor': 'rank-2',
  Member: 'rank-1',
};

const RANK_LABELS = {
  Commander: 'Commander 部門長',
  Supervisor: 'Supervisor 部門主管',
  'Deputy Supervisor': 'Deputy Supervisor 部門副主管',
  Member: 'Member 部門組員',
};

const VIEW_TITLES = {
  reports: '檢視報告',
  'write-report': '寫報告 / 案件建檔',
  photos: '檢視照片（蒐證圖庫）',
  suspects: '檢視涉案人員',
  'register-evidence': '證物登記',
  'evidence-list': '證物資料',
  gangs: '各幫派資料',
  members: '成員權限管理',
};

function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtDate(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('zh-TW', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}

function toast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3600);
}

async function api(url, options = {}) {
  const opts = {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'same-origin',
  };
  if (options.body !== undefined) {
    opts.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && state.user) {
      state.user = null;
      showLogin();
    }
    throw new Error(data.error || `請求失敗 (${res.status})`);
  }
  return data;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.readAsDataURL(file);
  });
}

function openModal(title, htmlContent) {
  document.getElementById('modal-title').textContent = title;
  const body = document.getElementById('modal-body');
  body.innerHTML = htmlContent;
  document.getElementById('modal-backdrop').classList.remove('hidden');
  return body;
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
  document.getElementById('modal-body').innerHTML = '';
}

function openLightbox(src, caption = '') {
  document.getElementById('lightbox-img').src = src;
  document.getElementById('lightbox-caption').textContent = caption;
  document.getElementById('lightbox').classList.remove('hidden');
}

function closeLightbox() {
  document.getElementById('lightbox').classList.add('hidden');
  document.getElementById('lightbox-img').src = '';
}

function statusBadge(status) {
  if (status === '調查中') return `<span class="badge badge-investigating">調查中</span>`;
  if (status === '待辦') return `<span class="badge badge-pending">待辦</span>`;
  if (status === '結案') return `<span class="badge badge-closed">結案</span>`;
  if (status === '通緝中') return `<span class="badge badge-secret">通緝中</span>`;
  if (status === '已收押') return `<span class="badge badge-pending">已收押</span>`;
  if (status === '已結案') return `<span class="badge badge-closed">已結案</span>`;
  return `<span class="badge badge-neutral">${esc(status)}</span>`;
}

function visibilityBadge(mode, allowedCount = 0) {
  if (mode === 'all') return `<span class="badge badge-neutral">全員公開</span>`;
  if (mode === 'deputy_plus') return `<span class="badge badge-pending">副主管以上</span>`;
  if (mode === 'supervisor_plus') return `<span class="badge badge-secret">部門主管以上</span>`;
  if (mode === 'commander') return `<span class="badge badge-secret">僅限部門長</span>`;
  if (mode === 'specific') return `<span class="badge badge-secret">指定人員 (${allowedCount + 1}人)</span>`;
  return `<span class="badge badge-neutral">${esc(mode)}</span>`;
}

function showLogin() {
  document.getElementById('login-screen').classList.remove('hidden');
  document.getElementById('app-shell').classList.add('hidden');
}

function showApp() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  renderUserHeader();
}

function renderUserHeader() {
  const u = state.user;
  if (!u) return;
  const p = u.permissions;
  const rankCls = RANK_CLASS[u.rank] || 'rank-1';

  document.getElementById('user-chip').innerHTML = `
    <span class="rank-pill ${rankCls}">${esc(u.rank)}</span>
    <strong>${esc(u.full_name)}</strong>
    <span style="color:var(--text-muted)">(${esc(u.badge_number)})</span>
  `;

  // Sidebar permission gating
  const isSupervisorPlus = p.can_manage_members;
  document.getElementById('nav-members').classList.toggle('hidden', !isSupervisorPlus);
  document.getElementById('admin-divider').classList.toggle('hidden', !isSupervisorPlus);
  document.getElementById('add-gang-btn').classList.toggle('hidden', !p.can_manage_gangs);

  const lines = [
    `<strong>目前權限：${esc(p.rank_label)}</strong>`,
    `• 建立報告 / 檢視照片 / 登記證物：✔`,
    `• 編輯全部報告 / 刪除 / 建立幫派：${p.can_edit_all_reports ? '✔' : '✖ (需副主管+)'}`,
    `• 編輯成員權限：${p.can_manage_members ? '✔' : '✖ (需主管+)'}`,
  ];
  document.getElementById('perm-summary').innerHTML = lines.join('<br>');
}

async function syncAllData() {
  const [officersRes, gangsRes, suspectsRes, reportsRes, evidenceRes] = await Promise.all([
    api('/api/officers/directory'),
    api('/api/gangs'),
    api('/api/suspects'),
    api('/api/reports'),
    api('/api/evidence'),
  ]);
  state.officers = officersRes.officers || [];
  state.gangs = gangsRes.gangs || [];
  state.suspects = suspectsRes.suspects || [];
  state.reports = reportsRes.reports || [];
  state.evidence = evidenceRes.evidence || [];

  if (state.user?.permissions?.can_manage_members) {
    const memRes = await api('/api/members');
    state.members = memRes.members || [];
  }
}

async function switchView(viewName, options = {}) {
  if (viewName === 'members' && !state.user?.permissions?.can_manage_members) {
    toast('權限不足：僅限部門主管以上人員檢視成員權限管理。', 'error');
    return;
  }

  state.currentView = viewName;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view-section').forEach((sec) => {
    sec.classList.toggle('hidden', sec.id !== `view-${viewName}`);
  });
  document.getElementById('view-title').textContent = VIEW_TITLES[viewName] || 'CIU MDT';
  document.querySelector('.sidebar').classList.remove('open');

  if (viewName === 'reports') {
    await loadAndRenderReports();
  } else if (viewName === 'write-report') {
    await prepareReportForm(options.editReport || null);
  } else if (viewName === 'photos') {
    await loadAndRenderPhotos();
  } else if (viewName === 'suspects') {
    await loadAndRenderSuspects();
  } else if (viewName === 'register-evidence') {
    await prepareEvidenceForm(options.editEvidence || null);
  } else if (viewName === 'evidence-list') {
    await loadAndRenderEvidence();
  } else if (viewName === 'gangs') {
    await loadAndRenderGangs();
  } else if (viewName === 'members') {
    await loadAndRenderMembers();
  }
}

/* ==================== REPORTS ==================== */
async function loadAndRenderReports() {
  const params = new URLSearchParams();
  if (state.reportFilters.status) params.set('status', state.reportFilters.status);
  if (state.reportFilters.q) params.set('q', state.reportFilters.q);
  const res = await api(`/api/reports?${params.toString()}`);
  state.reports = res.reports || [];

  // Stats across unfiltered visible reports
  const allRes = state.reportFilters.status || state.reportFilters.q
    ? await api('/api/reports')
    : res;
  const allVisible = allRes.reports || [];
  const cntInv = allVisible.filter((r) => r.status === '調查中').length;
  const cntPend = allVisible.filter((r) => r.status === '待辦').length;
  const cntClosed = allVisible.filter((r) => r.status === '結案').length;

  document.getElementById('report-stats').innerHTML = `
    <div class="stat-card"><div class="stat-label">可檢視案件總數</div><div class="stat-value">${allVisible.length}</div></div>
    <div class="stat-card"><div class="stat-label">調查中案件</div><div class="stat-value" style="color:var(--accent)">${cntInv}</div></div>
    <div class="stat-card"><div class="stat-label">待辦案件</div><div class="stat-value" style="color:var(--warning)">${cntPend}</div></div>
    <div class="stat-card"><div class="stat-label">已結案</div><div class="stat-value" style="color:var(--success)">${cntClosed}</div></div>
  `;

  const listEl = document.getElementById('reports-list');
  if (state.reports.length === 0) {
    listEl.innerHTML = `<div class="empty-state col-span-2">目前沒有符合條件或您有權限檢視的案件報告。</div>`;
    return;
  }

  listEl.innerHTML = state.reports
    .map((r) => {
      const suspectTags = r.suspects
        .map((s) => `<span class="badge badge-neutral">👤 ${esc(s.name)}</span>`)
        .join('');
      const gangTag = r.gang
        ? `<span class="badge badge-neutral" style="border-color:${esc(r.gang.color)};color:${esc(r.gang.color)}">🏴 ${esc(r.gang.name)}</span>`
        : '';
      return `
        <article class="mdt-card" data-report-id="${r.id}">
          <div class="card-top">
            <span class="card-code">${esc(r.case_number)}</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${visibilityBadge(r.visibility_mode, r.allowed_user_ids?.length || 0)}
              ${statusBadge(r.status)}
            </div>
          </div>
          <h4 class="card-title">${esc(r.title)}</h4>
          <div class="card-desc">${esc(r.summary)}</div>
          <div class="card-tags">
            ${gangTag}
            ${suspectTags}
            ${r.photos?.length ? `<span class="badge badge-neutral">🖼️ ${r.photos.length} 張照片</span>` : ''}
            ${r.evidence?.length ? `<span class="badge badge-neutral">📦 ${r.evidence.length} 件證物</span>` : ''}
          </div>
          <div class="card-meta">
            <span>承辦：${esc(r.handling_officer)}</span>
            <span>更新：${fmtDate(r.updated_at)}</span>
          </div>
        </article>
      `;
    })
    .join('');

  listEl.querySelectorAll('.mdt-card').forEach((card) => {
    card.addEventListener('click', () => {
      const id = Number.parseInt(card.dataset.reportId, 10);
      openReportDetail(id);
    });
  });
}

async function openReportDetail(reportId) {
  try {
    const { report: r } = await api(`/api/reports/${reportId}`);
    const suspectsHtml = r.suspects.length
      ? r.suspects
          .map(
            (s) =>
              `<button type="button" class="btn btn-ghost btn-xs jump-suspect" data-sid="${s.id}">👤 ${esc(s.name)}${s.alias ? ` (${esc(s.alias)})` : ''}</button>`
          )
          .join(' ')
      : '<span style="color:var(--text-muted)">無關聯資料庫人物</span>';

    const photosHtml = r.photos?.length
      ? `<div class="photo-preview-grid">${r.photos
          .map(
            (p) => `
            <div class="photo-thumb-card">
              <img src="${esc(p.file_path)}" data-zoom="${esc(p.file_path)}" data-cap="${esc(p.caption || r.case_number)}" />
              <div class="photo-thumb-foot"><small>${esc(p.caption || '現場照片')}</small></div>
            </div>`
          )
          .join('')}</div>`
      : '<span style="color:var(--text-muted)">無附件照片</span>';

    const evidenceHtml = r.evidence?.length
      ? r.evidence
          .map(
            (ev) =>
              `<span class="badge badge-neutral">📦 ${esc(ev.evidence_number)} · ${esc(ev.item_name)} (${esc(ev.status)})</span>`
          )
          .join(' ')
      : '<span style="color:var(--text-muted)">尚無關聯登記證物</span>';

    const allowedNames =
      r.visibility_mode === 'specific'
        ? `<div class="detail-block"><div class="detail-label">授權檢視名單（建立者＋指定人員）</div><div>建立者：${esc(r.creator?.full_name || '-')} ｜ 指定：${
            r.allowed_users?.length
              ? r.allowed_users.map((u) => `${esc(u.full_name)} (${esc(u.badge_number)})`).join('、')
              : '僅建立者本人'
          }</div></div>`
        : '';

    const html = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="card-code" style="font-size:15px;">${esc(r.case_number)}</span>
          ${statusBadge(r.status)}
          ${visibilityBadge(r.visibility_mode, r.allowed_user_ids?.length || 0)}
          ${r.gang ? `<span class="badge badge-neutral" style="border-color:${esc(r.gang.color)};color:${esc(r.gang.color)}">🏴 ${esc(r.gang.name)}</span>` : ''}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost btn-sm" id="modal-copy-discord">📋 複製 Discord 格式</button>
          ${r.can_edit ? `<button type="button" class="btn btn-primary btn-sm" id="modal-edit-report">✏️ 編輯報告</button>` : ''}
          ${r.can_delete ? `<button type="button" class="btn btn-danger btn-sm" id="modal-delete-report">🗑️ 刪除</button>` : ''}
        </div>
      </div>

      <div class="detail-block">
        <div class="detail-label">案件標題</div>
        <div style="font-weight:700;font-size:16px;">${esc(r.title)}</div>
      </div>

      <div class="form-grid" style="margin-bottom:12px;">
        <div class="detail-block" style="margin:0;">
          <div class="detail-label">承辦人員</div>
          <div>${esc(r.handling_officer)}</div>
        </div>
        <div class="detail-block" style="margin:0;">
          <div class="detail-label">建檔 / 最後更新</div>
          <div>${esc(r.creator?.full_name || '-')} ｜ ${fmtDate(r.updated_at)}</div>
        </div>
      </div>

      ${allowedNames}

      <div class="detail-block">
        <div class="detail-label">涉案人員</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">${suspectsHtml}</div>
        ${r.suspect_names_extra ? `<div style="margin-top:6px;font-size:13px;color:var(--text-muted);">補充涉案人：${esc(r.suspect_names_extra)}</div>` : ''}
      </div>

      <div class="detail-block">
        <div class="detail-label">案件大綱</div>
        <div class="pre-wrap">${esc(r.summary)}</div>
      </div>

      <div class="detail-block">
        <div class="detail-label">案件過程</div>
        <div class="pre-wrap">${esc(r.process_log)}</div>
      </div>

      <div class="detail-block">
        <div class="detail-label">關聯證物</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${evidenceHtml}</div>
      </div>

      <div class="detail-block">
        <div class="detail-label">相關照片附件</div>
        ${photosHtml}
      </div>
    `;

    const body = openModal(`案件卷宗 · ${r.case_number}`, html);
    body.querySelectorAll('[data-zoom]').forEach((img) => {
      img.addEventListener('click', () => openLightbox(img.dataset.zoom, img.dataset.cap));
    });
    body.querySelectorAll('.jump-suspect').forEach((btn) => {
      btn.addEventListener('click', () => {
        openSuspectDetail(Number.parseInt(btn.dataset.sid, 10));
      });
    });

    const copyBtn = body.querySelector('#modal-copy-discord');
    copyBtn?.addEventListener('click', async () => {
      const suspectStr = [
        ...r.suspects.map((s) => s.name),
        ...(r.suspect_names_extra ? [r.suspect_names_extra] : []),
      ].join('、') || '無';
      const md = [
        `**【CIU 案件調查報告】${r.case_number}**`,
        `> **狀態**：${r.status} ｜ **機密級別**：${r.visibility_label}`,
        `> **案件標題**：${r.title}`,
        `> **承辦人員**：${r.handling_officer}`,
        `> **涉案人員**：${suspectStr}`,
        r.gang ? `> **關聯幫派**：${r.gang.name}` : null,
        `\n**【案件大綱】**\n${r.summary}`,
        `\n**【案件過程】**\n${r.process_log}`,
      ]
        .filter(Boolean)
        .join('\n');
      await navigator.clipboard.writeText(md);
      toast('已複製 Discord 報告格式至剪貼簿！', 'success');
    });

    body.querySelector('#modal-edit-report')?.addEventListener('click', () => {
      closeModal();
      switchView('write-report', { editReport: r });
    });

    body.querySelector('#modal-delete-report')?.addEventListener('click', async () => {
      if (!confirm(`確定要永久刪除案件報告「${r.case_number}」嗎？`)) return;
      try {
        await api(`/api/reports/${r.id}`, { method: 'DELETE' });
        toast('報告已刪除。', 'success');
        closeModal();
        await loadAndRenderReports();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ==================== WRITE / EDIT REPORT ==================== */
async function prepareReportForm(editReport = null) {
  await syncAllData();
  state.reportFormNewPhotos = [];
  state.reportFormRemovedPhotoIds = [];
  state.reportFormExistingPhotos = editReport ? [...(editReport.photos || [])] : [];

  const isEdit = Boolean(editReport);
  document.getElementById('rf-id').value = isEdit ? editReport.id : '';
  document.getElementById('report-form-heading').textContent = isEdit
    ? `編輯案件報告：${editReport.case_number}`
    : '建立 CIU 案件調查報告';
  document.getElementById('rf-submit-btn').textContent = isEdit ? '儲存變更' : '儲存並發布報告';
  document.getElementById('cancel-edit-report-btn').classList.toggle('hidden', !isEdit);

  if (isEdit) {
    document.getElementById('rf-case-number').value = editReport.case_number;
  } else {
    const nextRes = await api('/api/reports/next-number');
    document.getElementById('rf-case-number').value = nextRes.case_number;
  }

  document.getElementById('rf-status').value = isEdit ? editReport.status : '調查中';
  document.getElementById('rf-title').value = isEdit ? editReport.title : '';
  document.getElementById('rf-handling-officer').value = isEdit
    ? editReport.handling_officer
    : `${state.user.full_name} (${state.user.badge_number})`;
  document.getElementById('rf-suspects-extra').value = isEdit ? editReport.suspect_names_extra || '' : '';
  document.getElementById('rf-summary').value = isEdit ? editReport.summary : '';
  document.getElementById('rf-process').value = isEdit ? editReport.process_log : '';
  document.getElementById('rf-visibility').value = isEdit ? editReport.visibility_mode : 'all';

  // Populate officer picker
  const picker = document.getElementById('rf-officer-picker');
  picker.innerHTML = `<option value="">-- 選擇警員加入 --</option>` +
    state.officers
      .map((o) => `<option value="${esc(o.full_name)} (${esc(o.badge_number)})">${esc(o.full_name)} (${esc(o.badge_number)} · ${esc(o.rank)})</option>`)
      .join('');

  // Populate gang select
  const gangSel = document.getElementById('rf-gang-id');
  gangSel.innerHTML = `<option value="">無關聯幫派</option>` +
    state.gangs.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join('');
  gangSel.value = isEdit && editReport.gang_id ? String(editReport.gang_id) : '';

  // Populate specific users checkboxes
  const allowedSet = new Set(isEdit ? editReport.allowed_user_ids || [] : []);
  document.getElementById('rf-specific-users-list').innerHTML = state.officers
    .map((o) => {
      const checked = allowedSet.has(o.id) ? 'checked' : '';
      return `
        <label class="check-chip">
          <input type="checkbox" class="rf-allowed-user" value="${o.id}" ${checked} />
          <span>${esc(o.full_name)} (${esc(o.badge_number)})</span>
        </label>
      `;
    })
    .join('');
  toggleSpecificUsersVisibility();

  // Populate suspects checkboxes
  const selectedSuspectIds = new Set(isEdit ? (editReport.suspects || []).map((s) => s.id) : []);
  renderReportSuspectCheckboxes(selectedSuspectIds);
  renderReportFormPhotos();
}

function renderReportSuspectCheckboxes(selectedSet) {
  const box = document.getElementById('rf-suspects-chips');
  if (state.suspects.length === 0) {
    box.innerHTML = `<span style="color:var(--text-muted);font-size:13px;">資料庫尚無涉案人員，可點擊右上方「+ 快速新增涉案人」。</span>`;
    return;
  }
  box.innerHTML = state.suspects
    .map((s) => {
      const checked = selectedSet.has(s.id) ? 'checked' : '';
      return `
        <label class="check-chip">
          <input type="checkbox" class="rf-suspect-cb" value="${s.id}" ${checked} />
          <span>${esc(s.name)}${s.alias ? ` (${esc(s.alias)})` : ''}</span>
        </label>
      `;
    })
    .join('');
}

function toggleSpecificUsersVisibility() {
  const mode = document.getElementById('rf-visibility').value;
  document.getElementById('rf-specific-users-wrap').classList.toggle('hidden', mode !== 'specific');
}

function renderReportFormPhotos() {
  const existingWrap = document.getElementById('rf-existing-photos');
  existingWrap.innerHTML = state.reportFormExistingPhotos
    .map(
      (p) => `
      <div class="photo-thumb-card">
        <img src="${esc(p.file_path)}" />
        <div class="photo-thumb-foot">
          <small>${esc(p.caption || '已儲存照片')}</small>
          <button type="button" class="btn btn-danger-outline btn-xs rm-existing-rf-photo" data-pid="${p.id}">移除</button>
        </div>
      </div>`
    )
    .join('');

  existingWrap.querySelectorAll('.rm-existing-rf-photo').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = Number.parseInt(btn.dataset.pid, 10);
      state.reportFormRemovedPhotoIds.push(pid);
      state.reportFormExistingPhotos = state.reportFormExistingPhotos.filter((p) => p.id !== pid);
      renderReportFormPhotos();
    });
  });

  const newWrap = document.getElementById('rf-new-photos');
  newWrap.innerHTML = state.reportFormNewPhotos
    .map(
      (p, idx) => `
      <div class="photo-thumb-card">
        <img src="${p.dataUrl}" />
        <div class="photo-thumb-foot">
          <input type="text" class="rf-new-cap" data-idx="${idx}" value="${esc(p.caption)}" placeholder="圖片說明（選填）" />
          <button type="button" class="btn btn-danger-outline btn-xs rm-new-rf-photo" data-idx="${idx}">移除</button>
        </div>
      </div>`
    )
    .join('');

  newWrap.querySelectorAll('.rf-new-cap').forEach((inp) => {
    inp.addEventListener('input', () => {
      state.reportFormNewPhotos[Number(inp.dataset.idx)].caption = inp.value;
    });
  });
  newWrap.querySelectorAll('.rm-new-rf-photo').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.reportFormNewPhotos.splice(Number(btn.dataset.idx), 1);
      renderReportFormPhotos();
    });
  });
}

/* ==================== PHOTOS GALLERY ==================== */
async function loadAndRenderPhotos() {
  const params = new URLSearchParams();
  if (state.photoFilters.source) params.set('source', state.photoFilters.source);
  if (state.photoFilters.q) params.set('q', state.photoFilters.q);
  const res = await api(`/api/photos?${params.toString()}`);
  state.photos = res.photos || [];

  const grid = document.getElementById('photos-grid');
  if (state.photos.length === 0) {
    grid.innerHTML = `<div class="empty-state col-span-2">目前沒有可檢視的相關照片。</div>`;
    return;
  }

  grid.innerHTML = state.photos
    .map(
      (p) => `
      <div class="gallery-card">
        <img src="${esc(p.file_path)}" data-zoom="${esc(p.file_path)}" data-cap="${esc(p.ref_code)} - ${esc(p.caption)}" />
        <div class="gallery-info">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="card-code">${esc(p.ref_code)}</span>
            <span class="badge badge-neutral">${p.source === 'report' ? '案件照片' : '證物照片'}</span>
          </div>
          <div style="font-weight:600;">${esc(p.caption)}</div>
          <div style="color:var(--text-muted);">${fmtDate(p.created_at)}</div>
          ${
            p.source === 'report'
              ? `<button type="button" class="btn btn-ghost btn-xs jump-photo-report" data-rid="${p.ref_id}">開啟對應報告</button>`
              : ''
          }
        </div>
      </div>`
    )
    .join('');

  grid.querySelectorAll('[data-zoom]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.dataset.zoom, img.dataset.cap));
  });
  grid.querySelectorAll('.jump-photo-report').forEach((btn) => {
    btn.addEventListener('click', () => openReportDetail(Number.parseInt(btn.dataset.rid, 10)));
  });
}

/* ==================== SUSPECTS ==================== */
async function loadAndRenderSuspects() {
  const q = document.getElementById('suspects-search').value.trim();
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  const res = await api(`/api/suspects?${params.toString()}`);
  state.suspects = res.suspects || [];

  const grid = document.getElementById('suspects-grid');
  if (state.suspects.length === 0) {
    grid.innerHTML = `<div class="empty-state col-span-2">尚無符合條件的涉案人員檔案。</div>`;
    return;
  }

  grid.innerHTML = state.suspects
    .map((s) => {
      const avatar = s.photo_path
        ? `<img class="avatar-box" src="${esc(s.photo_path)}" />`
        : `<div class="avatar-box">👤</div>`;
      return `
        <article class="mdt-card suspect-card" data-sid="${s.id}">
          <div class="avatar-row">
            ${avatar}
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <h4 class="card-title" style="truncate">${esc(s.name)}</h4>
                ${statusBadge(s.status)}
              </div>
              <div class="card-meta">
                ${s.alias ? `<span>綽號：${esc(s.alias)}</span>` : ''}
                ${s.cid ? `<span>CID：${esc(s.cid)}</span>` : ''}
                ${s.fingerprint ? `<span>指紋：<code>${esc(s.fingerprint)}</code></span>` : ''}
                ${s.phone ? `<span>BBCall/大哥大：${esc(s.phone)}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="card-tags">
            ${s.gang_name ? `<span class="badge badge-neutral" style="border-color:${esc(s.gang_color)};color:${esc(s.gang_color)}">🏴 ${esc(s.gang_name)}</span>` : '<span class="badge badge-neutral">無幫派紀錄</span>'}
            <span class="badge badge-neutral">📁 關聯案件 ${s.report_count}</span>
            <span class="badge badge-neutral">📦 扣押證物 ${s.evidence_count}</span>
          </div>
          ${s.notes ? `<div class="card-desc">${esc(s.notes)}</div>` : ''}
        </article>`;
    })
    .join('');

  grid.querySelectorAll('.suspect-card').forEach((card) => {
    card.addEventListener('click', () => openSuspectDetail(Number.parseInt(card.dataset.sid, 10)));
  });
}

async function openSuspectDetail(sid) {
  try {
    const { suspect: s, reports, evidence } = await api(`/api/suspects/${sid}`);
    const canDelete = state.user.permissions.can_delete_suspects;
    const avatar = s.photo_path
      ? `<img src="${esc(s.photo_path)}" data-zoom="${esc(s.photo_path)}" style="width:92px;height:92px;border-radius:10px;object-fit:cover;cursor:zoom-in;border:1px solid var(--border);" />`
      : `<div class="avatar-box" style="width:92px;height:92px;font-size:36px;">👤</div>`;

    const reportsHtml = reports.length
      ? reports
          .map(
            (r) =>
              `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);">
                <div><span class="card-code">${esc(r.case_number)}</span> ${esc(r.title)}</div>
                <button type="button" class="btn btn-ghost btn-xs jump-r" data-rid="${r.id}">檢視</button>
              </div>`
          )
          .join('')
      : '<span style="color:var(--text-muted)">尚無可檢視之關聯報告</span>';

    const evHtml = evidence.length
      ? evidence
          .map((e) => `<span class="badge badge-neutral">📦 ${esc(e.evidence_number)} · ${esc(e.item_name)}</span>`)
          .join(' ')
      : '<span style="color:var(--text-muted)">無扣押證物紀錄</span>';

    const body = openModal(
      `涉案人員檔案 · ${s.name}`,
      `
      <div style="display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;margin-bottom:16px;">
        ${avatar}
        <div style="flex:1;min-width:220px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <h3 style="margin:0;">${esc(s.name)} ${s.alias ? `<small style="color:var(--text-muted)">(${esc(s.alias)})</small>` : ''}</h3>
            ${statusBadge(s.status)}
          </div>
          <p style="margin:6px 0;color:var(--text-muted);font-size:13px;">
            CID：${esc(s.cid || '-')} ｜ 指紋：<code>${esc(s.fingerprint || '-')}</code> ｜ BBCall / 大哥大：${esc(s.phone || '-')} ｜ 幫派：${esc(s.gang_name || '無')}
          </p>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <button type="button" class="btn btn-primary btn-sm" id="edit-suspect-modal-btn">✏️ 編輯檔案</button>
            ${canDelete ? `<button type="button" class="btn btn-danger btn-sm" id="del-suspect-modal-btn">🗑️ 刪除</button>` : ''}
          </div>
        </div>
      </div>

      <div class="detail-block">
        <div class="detail-label">特徵與情資備註</div>
        <div class="pre-wrap">${esc(s.notes || '無備註')}</div>
      </div>

      <div class="detail-block">
        <div class="detail-label">關聯案件報告</div>
        ${reportsHtml}
      </div>

      <div class="detail-block">
        <div class="detail-label">扣押證物紀錄</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${evHtml}</div>
      </div>
      `
    );

    body.querySelectorAll('[data-zoom]').forEach((img) => {
      img.addEventListener('click', () => openLightbox(img.dataset.zoom, s.name));
    });
    body.querySelectorAll('.jump-r').forEach((btn) => {
      btn.addEventListener('click', () => openReportDetail(Number.parseInt(btn.dataset.rid, 10)));
    });
    body.querySelector('#edit-suspect-modal-btn').addEventListener('click', () => openSuspectFormModal(s));
    body.querySelector('#del-suspect-modal-btn')?.addEventListener('click', async () => {
      if (!confirm(`確定刪除涉案人員「${s.name}」檔案嗎？`)) return;
      await api(`/api/suspects/${s.id}`, { method: 'DELETE' });
      toast('已刪除涉案人員檔案。', 'success');
      closeModal();
      await loadAndRenderSuspects();
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openSuspectFormModal(existing = null, onCreated = null) {
  const isEdit = Boolean(existing);
  const gangOpts = `<option value="">無幫派關聯</option>` +
    state.gangs.map((g) => `<option value="${g.id}" ${existing?.gang_id === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('');

  const body = openModal(
    isEdit ? `編輯涉案人員：${existing.name}` : '新增涉案人員檔案',
    `
    <form id="suspect-modal-form" class="form-grid">
      <div class="field">
        <label>姓名 <span class="req">*</span></label>
        <input id="sm-name" required value="${esc(existing?.name || '')}" placeholder="RP 角色姓名" />
      </div>
      <div class="field">
        <label>綽號 / 別名</label>
        <input id="sm-alias" value="${esc(existing?.alias || '')}" placeholder="街頭代號" />
      </div>
      <div class="field">
        <label>身分證號 (CID)</label>
        <input id="sm-cid" value="${esc(existing?.cid || '')}" placeholder="例如 LS-884210" />
      </div>
      <div class="field">
        <label>指紋編號 / 特徵碼（數字及英文）</label>
        <input id="sm-fingerprint" value="${esc(existing?.fingerprint || '')}" placeholder="輸入數字及英文，例如 FP84A92C" />
      </div>
      <div class="field">
        <label>BBCall / 大哥大</label>
        <input id="sm-phone" value="${esc(existing?.phone || '')}" placeholder="例如 BBCall 094-8821 / 大哥大 090-555-0148" />
      </div>
      <div class="field">
        <label>所屬幫派</label>
        <select id="sm-gang">${gangOpts}</select>
      </div>
      <div class="field">
        <label>人員狀態</label>
        <select id="sm-status">
          ${['觀察中', '通緝中', '已收押', '已結案']
            .map((st) => `<option value="${st}" ${existing?.status === st ? 'selected' : ''}>${st}</option>`)
            .join('')}
        </select>
      </div>
      <div class="field col-span-2">
        <label>人員照片 / 大頭照</label>
        <input id="sm-photo" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
      </div>
      <div class="field col-span-2">
        <label>特徵與調查備註</label>
        <textarea id="sm-notes" rows="3" placeholder="刺青、常用車輛、活動習慣...">${esc(existing?.notes || '')}</textarea>
      </div>
      <div class="col-span-2 form-actions">
        <button type="submit" class="btn btn-primary">${isEdit ? '儲存修改' : '建立檔案'}</button>
      </div>
    </form>
    `
  );

  body.querySelector('#suspect-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fileInp = body.querySelector('#sm-photo');
      let photoData = null;
      if (fileInp.files[0]) {
        photoData = await fileToDataUrl(fileInp.files[0]);
      }
      const payload = {
        name: body.querySelector('#sm-name').value.trim(),
        alias: body.querySelector('#sm-alias').value.trim(),
        cid: body.querySelector('#sm-cid').value.trim(),
        fingerprint: body.querySelector('#sm-fingerprint').value.trim(),
        phone: body.querySelector('#sm-phone').value.trim(),
        gang_id: body.querySelector('#sm-gang').value || null,
        status: body.querySelector('#sm-status').value,
        notes: body.querySelector('#sm-notes').value.trim(),
        ...(photoData ? { photo_data: photoData } : {}),
      };
      let saved;
      if (isEdit) {
        const res = await api(`/api/suspects/${existing.id}`, { method: 'PUT', body: payload });
        saved = res.suspect;
        toast('涉案人員資料已更新。', 'success');
      } else {
        const res = await api('/api/suspects', { method: 'POST', body: payload });
        saved = res.suspect;
        toast('已建立涉案人員檔案。', 'success');
      }
      closeModal();
      if (onCreated) {
        onCreated(saved);
      } else {
        await loadAndRenderSuspects();
      }
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

/* ==================== EVIDENCE ==================== */
async function prepareEvidenceForm(editEv = null) {
  await syncAllData();
  state.evFormNewPhotos = [];
  state.evFormRemovedPhotoIds = [];
  state.evFormExistingPhotos = editEv ? [...(editEv.photos || [])] : [];

  const isEdit = Boolean(editEv);
  document.getElementById('ef-id').value = isEdit ? editEv.id : '';
  document.getElementById('ev-form-heading').textContent = isEdit
    ? `編輯證物資料：${editEv.evidence_number}`
    : '證物登記建檔';
  document.getElementById('ef-submit-btn').textContent = isEdit ? '儲存證物變更' : '完成證物登記';
  document.getElementById('cancel-edit-ev-btn').classList.toggle('hidden', !isEdit);
  document.getElementById('ef-number').readOnly = isEdit;
  document.getElementById('ef-auto-num-btn').classList.toggle('hidden', isEdit);

  if (isEdit) {
    document.getElementById('ef-number').value = editEv.evidence_number;
  } else {
    const nextRes = await api('/api/evidence/next-number');
    document.getElementById('ef-number').value = nextRes.evidence_number;
  }

  document.getElementById('ef-category').value = isEdit ? editEv.category : '槍械武器';
  document.getElementById('ef-item-name').value = isEdit ? editEv.item_name : '';
  document.getElementById('ef-quantity').value = isEdit ? editEv.quantity : '1';
  document.getElementById('ef-serial').value = isEdit ? editEv.serial_number || '' : '';
  document.getElementById('ef-status').value = isEdit ? editEv.status : '扣押保管中';
  document.getElementById('ef-seized-from').value = isEdit ? editEv.seized_from_name || '' : '';
  document.getElementById('ef-seized-loc').value = isEdit ? editEv.seized_location || '' : '';
  document.getElementById('ef-storage-loc').value = isEdit ? editEv.storage_location || '' : '';
  document.getElementById('ef-desc').value = isEdit ? editEv.description || '' : '';

  const repSel = document.getElementById('ef-report-id');
  repSel.innerHTML = `<option value="">無關聯案件</option>` +
    state.reports.map((r) => `<option value="${r.id}">${esc(r.case_number)} · ${esc(r.title)}</option>`).join('');
  repSel.value = isEdit && editEv.report_id ? String(editEv.report_id) : '';

  const suspSel = document.getElementById('ef-suspect-id');
  suspSel.innerHTML = `<option value="">無 / 下方手動填寫</option>` +
    state.suspects.map((s) => `<option value="${s.id}">${esc(s.name)}${s.alias ? ` (${esc(s.alias)})` : ''}</option>`).join('');
  suspSel.value = isEdit && editEv.suspect_id ? String(editEv.suspect_id) : '';

  renderEvidenceFormPhotos();
}

function renderEvidenceFormPhotos() {
  const exWrap = document.getElementById('ef-existing-photos');
  exWrap.innerHTML = state.evFormExistingPhotos
    .map(
      (p) => `
      <div class="photo-thumb-card">
        <img src="${esc(p.file_path)}" />
        <div class="photo-thumb-foot">
          <small>${esc(p.caption || '證物照片')}</small>
          <button type="button" class="btn btn-danger-outline btn-xs rm-existing-ev-photo" data-pid="${p.id}">移除</button>
        </div>
      </div>`
    )
    .join('');

  exWrap.querySelectorAll('.rm-existing-ev-photo').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = Number.parseInt(btn.dataset.pid, 10);
      state.evFormRemovedPhotoIds.push(pid);
      state.evFormExistingPhotos = state.evFormExistingPhotos.filter((p) => p.id !== pid);
      renderEvidenceFormPhotos();
    });
  });

  const newWrap = document.getElementById('ef-new-photos');
  newWrap.innerHTML = state.evFormNewPhotos
    .map(
      (p, idx) => `
      <div class="photo-thumb-card">
        <img src="${p.dataUrl}" />
        <div class="photo-thumb-foot">
          <input type="text" class="ef-new-cap" data-idx="${idx}" value="${esc(p.caption)}" placeholder="照片備註" />
          <button type="button" class="btn btn-danger-outline btn-xs rm-new-ev-photo" data-idx="${idx}">移除</button>
        </div>
      </div>`
    )
    .join('');

  newWrap.querySelectorAll('.ef-new-cap').forEach((inp) => {
    inp.addEventListener('input', () => {
      state.evFormNewPhotos[Number(inp.dataset.idx)].caption = inp.value;
    });
  });
  newWrap.querySelectorAll('.rm-new-ev-photo').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.evFormNewPhotos.splice(Number(btn.dataset.idx), 1);
      renderEvidenceFormPhotos();
    });
  });
}

async function loadAndRenderEvidence() {
  const params = new URLSearchParams();
  const q = document.getElementById('evidence-search').value.trim();
  const cat = document.getElementById('evidence-cat-filter').value;
  const st = document.getElementById('evidence-status-filter').value;
  if (q) params.set('q', q);
  if (cat) params.set('category', cat);
  if (st) params.set('status', st);

  const res = await api(`/api/evidence?${params.toString()}`);
  state.evidence = res.evidence || [];

  const wrap = document.getElementById('evidence-table-wrap');
  if (state.evidence.length === 0) {
    wrap.innerHTML = `<div class="empty-state">查無符合條件的證物資料。</div>`;
    return;
  }

  wrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>證物編號</th>
          <th>類別</th>
          <th>名稱 / 數量</th>
          <th>序號</th>
          <th>關聯案件</th>
          <th>扣押對象</th>
          <th>保管位置</th>
          <th>狀態</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        ${state.evidence
          .map(
            (ev) => `
          <tr>
            <td><span class="card-code">${esc(ev.evidence_number)}</span></td>
            <td><span class="badge badge-neutral">${esc(ev.category)}</span></td>
            <td><strong>${esc(ev.item_name)}</strong> <small style="color:var(--text-muted)">x${esc(ev.quantity)}</small></td>
            <td><code>${esc(ev.serial_number || '-')}</code></td>
            <td>${ev.case_number ? esc(ev.case_number) : '-'}</td>
            <td>${esc(ev.suspect_name || ev.seized_from_name || '-')}</td>
            <td>${esc(ev.storage_location || '-')}</td>
            <td>${statusBadge(ev.status)}</td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-ghost btn-xs view-ev-btn" data-eid="${ev.id}">檢視</button>
              ${ev.can_edit ? `<button type="button" class="btn btn-ghost btn-xs edit-ev-btn" data-eid="${ev.id}">編輯</button>` : ''}
              ${ev.can_delete ? `<button type="button" class="btn btn-danger-outline btn-xs del-ev-btn" data-eid="${ev.id}">刪除</button>` : ''}
            </td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  `;

  wrap.querySelectorAll('.view-ev-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ev = state.evidence.find((x) => x.id === Number(btn.dataset.eid));
      if (ev) openEvidenceDetail(ev);
    });
  });
  wrap.querySelectorAll('.edit-ev-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ev = state.evidence.find((x) => x.id === Number(btn.dataset.eid));
      if (ev) switchView('register-evidence', { editEvidence: ev });
    });
  });
  wrap.querySelectorAll('.del-ev-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ev = state.evidence.find((x) => x.id === Number(btn.dataset.eid));
      if (!ev || !confirm(`確定刪除證物「${ev.evidence_number}」？`)) return;
      await api(`/api/evidence/${ev.id}`, { method: 'DELETE' });
      toast('證物紀錄已刪除。', 'success');
      await loadAndRenderEvidence();
    });
  });
}

function openEvidenceDetail(ev) {
  const photosHtml = ev.photos?.length
    ? `<div class="photo-preview-grid">${ev.photos
        .map(
          (p) => `
          <div class="photo-thumb-card">
            <img src="${esc(p.file_path)}" data-zoom="${esc(p.file_path)}" data-cap="${esc(ev.evidence_number)} - ${esc(p.caption || ev.item_name)}" />
            <div class="photo-thumb-foot"><small>${esc(p.caption || '證物照片')}</small></div>
          </div>`
        )
        .join('')}</div>`
    : '<span style="color:var(--text-muted)">無證物照片</span>';

  const body = openModal(
    `證物詳細資料 · ${ev.evidence_number}`,
    `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
      <div style="display:flex;gap:8px;align-items:center;">
        <span class="card-code" style="font-size:15px;">${esc(ev.evidence_number)}</span>
        <span class="badge badge-neutral">${esc(ev.category)}</span>
        ${statusBadge(ev.status)}
      </div>
      ${ev.can_edit ? `<button type="button" class="btn btn-primary btn-sm" id="modal-edit-ev">✏️ 編輯證物</button>` : ''}
    </div>

    <div class="form-grid" style="margin-bottom:12px;">
      <div class="detail-block" style="margin:0;"><div class="detail-label">證物名稱與數量</div><div>${esc(ev.item_name)} (數量：${esc(ev.quantity)})</div></div>
      <div class="detail-block" style="margin:0;"><div class="detail-label">序號 / 特徵</div><div><code>${esc(ev.serial_number || '-')}</code></div></div>
      <div class="detail-block" style="margin:0;"><div class="detail-label">關聯案件</div><div>${esc(ev.case_number || '無')}</div></div>
      <div class="detail-block" style="margin:0;"><div class="detail-label">扣押對象</div><div>${esc(ev.suspect_name || ev.seized_from_name || '-')}</div></div>
      <div class="detail-block" style="margin:0;"><div class="detail-label">查獲地點</div><div>${esc(ev.seized_location || '-')}</div></div>
      <div class="detail-block" style="margin:0;"><div class="detail-label">保管位置</div><div>${esc(ev.storage_location || '-')}</div></div>
      <div class="detail-block" style="margin:0;"><div class="detail-label">登記警員</div><div>${esc(ev.registered_by_name)}</div></div>
      <div class="detail-block" style="margin:0;"><div class="detail-label">登記時間</div><div>${fmtDate(ev.created_at)}</div></div>
    </div>

    <div class="detail-block">
      <div class="detail-label">描述與採證備註</div>
      <div class="pre-wrap">${esc(ev.description || '無描述')}</div>
    </div>

    <div class="detail-block">
      <div class="detail-label">證物實體照片</div>
      ${photosHtml}
    </div>
    `
  );

  body.querySelectorAll('[data-zoom]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.dataset.zoom, img.dataset.cap));
  });
  body.querySelector('#modal-edit-ev')?.addEventListener('click', () => {
    closeModal();
    switchView('register-evidence', { editEvidence: ev });
  });
}

/* ==================== GANGS ==================== */
async function loadAndRenderGangs() {
  const q = document.getElementById('gangs-search').value.trim();
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  const res = await api(`/api/gangs?${params.toString()}`);
  state.gangs = res.gangs || [];

  const grid = document.getElementById('gangs-grid');
  if (state.gangs.length === 0) {
    grid.innerHTML = `<div class="empty-state col-span-2">尚無幫派情報資料。</div>`;
    return;
  }

  grid.innerHTML = state.gangs
    .map(
      (g) => `
      <article class="mdt-card gang-card" data-gid="${g.id}">
        <div class="gang-stripe" style="background:${esc(g.color || '#ef4444')}"></div>
        <div class="card-top">
          <div>
            <h4 class="card-title">${esc(g.name)} ${g.short_tag ? `<small style="color:var(--text-muted)">[${esc(g.short_tag)}]</small>` : ''}</h4>
          </div>
          <span class="badge ${g.threat_level === '極高' || g.threat_level === '高' ? 'badge-secret' : 'badge-pending'}">威脅：${esc(g.threat_level)}</span>
        </div>
        <div class="card-meta">
          <span>據點：${esc(g.territory || '未明')}</span>
        </div>
        <div class="card-desc">${esc(g.notes || '無情資描述')}</div>
        <div class="card-tags">
          <span class="badge badge-neutral">👤 已知成員 ${g.suspect_count}</span>
          <span class="badge badge-neutral">📁 相關案件 ${g.report_count}</span>
        </div>
      </article>`
    )
    .join('');

  grid.querySelectorAll('.gang-card').forEach((card) => {
    card.addEventListener('click', () => openGangDetail(Number.parseInt(card.dataset.gid, 10)));
  });
}

async function openGangDetail(gid) {
  try {
    const { gang: g, suspects, reports } = await api(`/api/gangs/${gid}`);
    const canManage = state.user.permissions.can_manage_gangs;

    const suspectsHtml = suspects.length
      ? suspects
          .map(
            (s) =>
              `<button type="button" class="btn btn-ghost btn-xs jump-gang-suspect" data-sid="${s.id}">👤 ${esc(s.name)} (${esc(s.status)})</button>`
          )
          .join(' ')
      : '<span style="color:var(--text-muted)">尚無建檔成員</span>';

    const reportsHtml = reports.length
      ? reports
          .map(
            (r) =>
              `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);">
                <div><span class="card-code">${esc(r.case_number)}</span> ${esc(r.title)}</div>
                <button type="button" class="btn btn-ghost btn-xs jump-gang-report" data-rid="${r.id}">檢視</button>
              </div>`
          )
          .join('')
      : '<span style="color:var(--text-muted)">尚無可檢視之相關案件</span>';

    const body = openModal(
      `幫派情報檔案 · ${g.name}`,
      `
      <div class="gang-stripe" style="background:${esc(g.color)};margin-bottom:12px;"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0;">${esc(g.name)} ${g.short_tag ? `<code>${esc(g.short_tag)}</code>` : ''}</h3>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="badge ${g.threat_level === '極高' || g.threat_level === '高' ? 'badge-secret' : 'badge-pending'}">威脅等級：${esc(g.threat_level)}</span>
          ${canManage ? `<button type="button" class="btn btn-primary btn-sm" id="edit-gang-btn">✏️ 編輯幫派</button>` : ''}
          ${canManage ? `<button type="button" class="btn btn-danger btn-sm" id="del-gang-btn">🗑️ 刪除</button>` : ''}
        </div>
      </div>

      ${g.photo_path ? `<div style="margin-bottom:12px;"><img src="${esc(g.photo_path)}" data-zoom="${esc(g.photo_path)}" style="max-height:200px;border-radius:8px;cursor:zoom-in;border:1px solid var(--border);" /></div>` : ''}

      <div class="form-grid" style="margin-bottom:12px;">
        <div class="detail-block" style="margin:0;"><div class="detail-label">活動據點 / 地盤</div><div>${esc(g.territory || '-')}</div></div>
        <div class="detail-block" style="margin:0;"><div class="detail-label">已知幹部 / 首領</div><div>${esc(g.leaders || '-')}</div></div>
      </div>

      <div class="detail-block">
        <div class="detail-label">常用載具與穿著特徵</div>
        <div class="pre-wrap">${esc(g.vehicles_features || '-')}</div>
      </div>

      <div class="detail-block">
        <div class="detail-label">情資分析筆記</div>
        <div class="pre-wrap">${esc(g.notes || '-')}</div>
      </div>

      <div class="detail-block">
        <div class="detail-label">已知幫派涉案人員</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${suspectsHtml}</div>
      </div>

      <div class="detail-block">
        <div class="detail-label">關聯 CIU 案件</div>
        ${reportsHtml}
      </div>
      `
    );

    body.querySelectorAll('[data-zoom]').forEach((img) => {
      img.addEventListener('click', () => openLightbox(img.dataset.zoom, g.name));
    });
    body.querySelectorAll('.jump-gang-suspect').forEach((btn) => {
      btn.addEventListener('click', () => openSuspectDetail(Number.parseInt(btn.dataset.sid, 10)));
    });
    body.querySelectorAll('.jump-gang-report').forEach((btn) => {
      btn.addEventListener('click', () => openReportDetail(Number.parseInt(btn.dataset.rid, 10)));
    });
    body.querySelector('#edit-gang-btn')?.addEventListener('click', () => openGangFormModal(g));
    body.querySelector('#del-gang-btn')?.addEventListener('click', async () => {
      if (!confirm(`確定刪除幫派「${g.name}」資料嗎？`)) return;
      await api(`/api/gangs/${g.id}`, { method: 'DELETE' });
      toast('已刪除幫派資料。', 'success');
      closeModal();
      await loadAndRenderGangs();
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openGangFormModal(existing = null) {
  const isEdit = Boolean(existing);
  const body = openModal(
    isEdit ? `編輯幫派資料：${existing.name}` : '建立各幫派資料',
    `
    <form id="gang-modal-form" class="form-grid">
      <div class="field">
        <label>幫派名稱 <span class="req">*</span></label>
        <input id="gm-name" required value="${esc(existing?.name || '')}" placeholder="例如：Vagos 黃幫" />
      </div>
      <div class="field">
        <label>簡稱 / 縮寫</label>
        <input id="gm-tag" value="${esc(existing?.short_tag || '')}" placeholder="例如：LSV" />
      </div>
      <div class="field">
        <label>代表色標記</label>
        <input id="gm-color" type="color" value="${esc(existing?.color || '#eab308')}" style="height:40px;padding:4px;" />
      </div>
      <div class="field">
        <label>威脅等級</label>
        <select id="gm-threat">
          ${['低', '中', '高', '極高']
            .map((lv) => `<option value="${lv}" ${existing?.threat_level === lv ? 'selected' : ''}>${lv}</option>`)
            .join('')}
        </select>
      </div>
      <div class="field col-span-2">
        <label>主要活動地盤 / 據點</label>
        <input id="gm-territory" value="${esc(existing?.territory || '')}" placeholder="例如：Rancho / 南部工業區" />
      </div>
      <div class="field col-span-2">
        <label>已知首領 / 幹部</label>
        <input id="gm-leaders" value="${esc(existing?.leaders || '')}" placeholder="已知高層姓名或代號" />
      </div>
      <div class="field col-span-2">
        <label>常用載具與辨識特徵</label>
        <textarea id="gm-vehicles" rows="2" placeholder="代表車色、改裝車款、服飾標誌...">${esc(existing?.vehicles_features || '')}</textarea>
      </div>
      <div class="field col-span-2">
        <label>幫派情資備註</label>
        <textarea id="gm-notes" rows="3" placeholder="犯罪型態、軍火/毒品路線、交火紀錄...">${esc(existing?.notes || '')}</textarea>
      </div>
      <div class="field col-span-2">
        <label>幫派標誌 / 據點照片</label>
        <input id="gm-photo" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
      </div>
      <div class="col-span-2 form-actions">
        <button type="submit" class="btn btn-primary">${isEdit ? '儲存幫派變更' : '建立幫派資料'}</button>
      </div>
    </form>
    `
  );

  body.querySelector('#gang-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fileInp = body.querySelector('#gm-photo');
      let photoData = null;
      if (fileInp.files[0]) photoData = await fileToDataUrl(fileInp.files[0]);
      const payload = {
        name: body.querySelector('#gm-name').value.trim(),
        short_tag: body.querySelector('#gm-tag').value.trim(),
        color: body.querySelector('#gm-color').value,
        threat_level: body.querySelector('#gm-threat').value,
        territory: body.querySelector('#gm-territory').value.trim(),
        leaders: body.querySelector('#gm-leaders').value.trim(),
        vehicles_features: body.querySelector('#gm-vehicles').value.trim(),
        notes: body.querySelector('#gm-notes').value.trim(),
        ...(photoData ? { photo_data: photoData } : {}),
      };
      if (isEdit) {
        await api(`/api/gangs/${existing.id}`, { method: 'PUT', body: payload });
        toast('幫派資料已更新。', 'success');
      } else {
        await api('/api/gangs', { method: 'POST', body: payload });
        toast('已建立新幫派資料。', 'success');
      }
      closeModal();
      await loadAndRenderGangs();
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

/* ==================== MEMBERS & PERMISSIONS (Supervisor+) ==================== */
async function loadAndRenderMembers() {
  const res = await api('/api/members');
  state.members = res.members || [];
  const isCommander = state.user.rank === 'Commander';

  const wrap = document.getElementById('members-table-wrap');
  wrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>警員姓名</th>
          <th>警號</th>
          <th>登入帳號</th>
          <th>目前職階 / 權限</th>
          <th>帳號狀態</th>
          <th>最後登入</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        ${state.members
          .map((m) => {
            const canEditThis = m.rank !== 'Commander' || isCommander;
            return `
              <tr>
                <td><strong>${esc(m.full_name)}</strong></td>
                <td><code>${esc(m.badge_number)}</code></td>
                <td>${esc(m.username)}</td>
                <td><span class="rank-pill ${RANK_CLASS[m.rank] || 'rank-1'}">${esc(RANK_LABELS[m.rank] || m.rank)}</span></td>
                <td>${m.active ? '<span class="badge badge-closed">啟用中</span>' : '<span class="badge badge-secret">已停用</span>'}</td>
                <td>${fmtDate(m.last_login_at)}</td>
                <td>
                  ${
                    canEditThis
                      ? `<button type="button" class="btn btn-primary btn-xs edit-member-btn" data-mid="${m.id}">編輯權限 / 資料</button>`
                      : `<span style="color:var(--text-muted);font-size:12px;">僅 Commander 可編輯</span>`
                  }
                </td>
              </tr>
            `;
          })
          .join('')}
      </tbody>
    </table>
  `;

  wrap.querySelectorAll('.edit-member-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = state.members.find((x) => x.id === Number(btn.dataset.mid));
      if (m) openMemberFormModal(m);
    });
  });
}

function openMemberFormModal(existing = null) {
  const isEdit = Boolean(existing);
  const isCommander = state.user.rank === 'Commander';
  const availableRanks = ['Member', 'Deputy Supervisor', 'Supervisor', ...(isCommander ? ['Commander'] : [])];

  const body = openModal(
    isEdit ? `編輯成員權限：${existing.full_name}` : '新增 CIU 警員帳號',
    `
    <form id="member-modal-form" class="form-grid">
      <div class="field">
        <label>警員姓名 <span class="req">*</span></label>
        <input id="mm-fullname" required value="${esc(existing?.full_name || '')}" placeholder="例如：陳大明 (Alex Chen)" />
      </div>
      <div class="field">
        <label>警號 <span class="req">*</span></label>
        <input id="mm-badge" required value="${esc(existing?.badge_number || '')}" placeholder="例如：CIU-12" />
      </div>
      <div class="field">
        <label>登入帳號 <span class="req">*</span></label>
        <input id="mm-username" required ${isEdit ? 'disabled' : ''} value="${esc(existing?.username || '')}" placeholder="英文帳號" />
      </div>
      <div class="field">
        <label>${isEdit ? '重設密碼（留空表示不修改）' : '初始密碼 *'}</label>
        <input id="mm-password" type="password" ${isEdit ? '' : 'required'} placeholder="${isEdit ? '輸入新密碼才重設' : '至少 4 碼'}" />
      </div>
      <div class="field">
        <label>職階與權限 <span class="req">*</span></label>
        <select id="mm-rank">
          ${availableRanks
            .map((rk) => `<option value="${rk}" ${existing?.rank === rk ? 'selected' : ''}>${esc(RANK_LABELS[rk])}</option>`)
            .join('')}
        </select>
      </div>
      ${
        isEdit
          ? `<div class="field">
              <label>帳號狀態</label>
              <select id="mm-active">
                <option value="1" ${existing.active ? 'selected' : ''}>啟用中</option>
                <option value="0" ${!existing.active ? 'selected' : ''}>停用帳號</option>
              </select>
            </div>`
          : '<div></div>'
      }
      <div class="col-span-2 detail-block" style="font-size:12px;color:var(--text-muted);margin:0;">
        <strong>權限說明：</strong><br/>
        • <strong>Member 部門組員</strong>：建立報告、檢視報告、檢視照片、檢視涉案人員、證物登記、證物資料、檢視幫派資料<br/>
        • <strong>Deputy Supervisor 部門副主管</strong>：組員全權限 ＋ 編輯全部報告/刪除報告 ＋ 建立/編輯幫派 ＋ 編輯證物<br/>
        • <strong>Supervisor 部門主管</strong>：副主管全權限 ＋ 編輯成員權限<br/>
        • <strong>Commander 部門長</strong>：最高權限（可指派與管理 Supervisor / Commander）
      </div>
      <div class="col-span-2 form-actions">
        <button type="submit" class="btn btn-primary">${isEdit ? '儲存權限設定' : '建立成員帳號'}</button>
      </div>
    </form>
    `
  );

  body.querySelector('#member-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      if (isEdit) {
        const payload = {
          full_name: body.querySelector('#mm-fullname').value.trim(),
          badge_number: body.querySelector('#mm-badge').value.trim(),
          rank: body.querySelector('#mm-rank').value,
          active: body.querySelector('#mm-active').value === '1',
        };
        const pwd = body.querySelector('#mm-password').value;
        if (pwd) payload.reset_password = pwd;
        await api(`/api/members/${existing.id}`, { method: 'PATCH', body: payload });
        toast('已更新成員權限與資料。', 'success');
      } else {
        await api('/api/members', {
          method: 'POST',
          body: {
            full_name: body.querySelector('#mm-fullname').value.trim(),
            badge_number: body.querySelector('#mm-badge').value.trim(),
            username: body.querySelector('#mm-username').value.trim(),
            password: body.querySelector('#mm-password').value,
            rank: body.querySelector('#mm-rank').value,
          },
        });
        toast('已新增 CIU 警員帳號。', 'success');
      }
      closeModal();
      await loadAndRenderMembers();
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

/* ==================== BOOTSTRAP & EVENTS ==================== */
function initClock() {
  const el = document.getElementById('live-clock');
  const tick = () => {
    el.textContent = new Date().toLocaleString('zh-TW', {
      timeZone: 'Asia/Taipei',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };
  tick();
  setInterval(tick, 1000);
}

function bindEvents() {
  // Demo quick login fill
  document.querySelectorAll('.demo-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('login-username').value = btn.dataset.user;
      document.getElementById('login-password').value = btn.dataset.pass;
    });
  });

  // Login submit
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: {
          username: document.getElementById('login-username').value.trim(),
          password: document.getElementById('login-password').value,
        },
      });
      state.user = res.user;
      showApp();
      await syncAllData();
      await switchView('reports');
      toast(`歡迎值勤，${state.user.full_name}`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Logout
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    state.user = null;
    showLogin();
  });

  // Change password
  document.getElementById('change-pwd-btn').addEventListener('click', () => {
    const body = openModal(
      '修改個人登入密碼',
      `
      <form id="chg-pwd-form" class="form-stack">
        <div class="field"><label>目前密碼</label><input id="cp-old" type="password" required /></div>
        <div class="field"><label>新密碼（至少 4 碼）</label><input id="cp-new" type="password" required /></div>
        <button type="submit" class="btn btn-primary">確認更新密碼</button>
      </form>`
    );
    body.querySelector('#chg-pwd-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/auth/change-password', {
          method: 'POST',
          body: {
            old_password: body.querySelector('#cp-old').value,
            new_password: body.querySelector('#cp-new').value,
          },
        });
        toast('密碼已更新。', 'success');
        closeModal();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  // Mobile sidebar toggle
  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.querySelector('.sidebar').classList.toggle('open');
  });

  // Refresh button
  document.getElementById('refresh-btn').addEventListener('click', async () => {
    try {
      await syncAllData();
      await switchView(state.currentView);
      toast('已同步最新伺服器資料。', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Nav menu
  document.getElementById('nav-menu').addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-item');
    if (btn && btn.dataset.view) {
      switchView(btn.dataset.view);
    }
  });

  // Modal & Lightbox close
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
  document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
  document.getElementById('lightbox').addEventListener('click', (e) => {
    if (e.target.id === 'lightbox') closeLightbox();
  });

  // Reports filters
  document.getElementById('reports-search').addEventListener('input', (e) => {
    state.reportFilters.q = e.target.value;
    loadAndRenderReports();
  });
  document.getElementById('reports-status-tabs').addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    document.querySelectorAll('#reports-status-tabs .pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    state.reportFilters.status = pill.dataset.status;
    loadAndRenderReports();
  });
  document.getElementById('goto-write-report-btn').addEventListener('click', () => switchView('write-report'));

  // Write Report form controls
  document.getElementById('rf-auto-case-btn').addEventListener('click', async () => {
    const res = await api('/api/reports/next-number');
    document.getElementById('rf-case-number').value = res.case_number;
  });
  document.getElementById('rf-officer-picker').addEventListener('change', (e) => {
    const val = e.target.value;
    if (!val) return;
    const inp = document.getElementById('rf-handling-officer');
    const cur = inp.value.trim();
    if (!cur) inp.value = val;
    else if (!cur.includes(val)) inp.value = `${cur}、${val}`;
    e.target.value = '';
  });
  document.getElementById('rf-visibility').addEventListener('change', toggleSpecificUsersVisibility);
  document.getElementById('rf-quick-suspect-btn').addEventListener('click', () => {
    openSuspectFormModal(null, async (created) => {
      const checkedIds = new Set(
        [...document.querySelectorAll('.rf-suspect-cb:checked')].map((cb) => Number(cb.value))
      );
      checkedIds.add(created.id);
      const res = await api('/api/suspects');
      state.suspects = res.suspects || [];
      renderReportSuspectCheckboxes(checkedIds);
    });
  });
  document.getElementById('cancel-edit-report-btn').addEventListener('click', () => switchView('reports'));

  document.getElementById('rf-photo-input').addEventListener('change', async (e) => {
    for (const file of e.target.files) {
      try {
        const dataUrl = await fileToDataUrl(file);
        state.reportFormNewPhotos.push({ dataUrl, caption: file.name.replace(/\.[^.]+$/, '') });
      } catch (err) {
        toast(err.message, 'error');
      }
    }
    e.target.value = '';
    renderReportFormPhotos();
  });

  document.getElementById('report-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const editId = document.getElementById('rf-id').value;
      const suspectIds = [...document.querySelectorAll('.rf-suspect-cb:checked')].map((cb) => Number(cb.value));
      const allowedUserIds = [...document.querySelectorAll('.rf-allowed-user:checked')].map((cb) => Number(cb.value));
      const visibilityMode = document.getElementById('rf-visibility').value;

      const basePayload = {
        case_number: document.getElementById('rf-case-number').value.trim(),
        status: document.getElementById('rf-status').value,
        title: document.getElementById('rf-title').value.trim(),
        handling_officer: document.getElementById('rf-handling-officer').value.trim(),
        gang_id: document.getElementById('rf-gang-id').value || null,
        visibility_mode: visibilityMode,
        allowed_user_ids: visibilityMode === 'specific' ? allowedUserIds : [],
        suspect_ids: suspectIds,
        suspect_names_extra: document.getElementById('rf-suspects-extra').value.trim(),
        summary: document.getElementById('rf-summary').value.trim(),
        process_log: document.getElementById('rf-process').value.trim(),
      };

      if (editId) {
        await api(`/api/reports/${editId}`, {
          method: 'PUT',
          body: {
            ...basePayload,
            new_photos: state.reportFormNewPhotos,
            remove_photo_ids: state.reportFormRemovedPhotoIds,
          },
        });
        toast('案件報告已更新！', 'success');
      } else {
        await api('/api/reports', {
          method: 'POST',
          body: {
            ...basePayload,
            photos: state.reportFormNewPhotos,
          },
        });
        toast('案件報告已發布！', 'success');
      }
      await switchView('reports');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Photos Gallery
  document.getElementById('photos-search').addEventListener('input', (e) => {
    state.photoFilters.q = e.target.value;
    loadAndRenderPhotos();
  });
  document.getElementById('photos-source-tabs').addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    document.querySelectorAll('#photos-source-tabs .pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    state.photoFilters.source = pill.dataset.source;
    loadAndRenderPhotos();
  });

  // Suspects
  document.getElementById('suspects-search').addEventListener('input', loadAndRenderSuspects);
  document.getElementById('add-suspect-btn').addEventListener('click', () => openSuspectFormModal(null));

  // Evidence Form
  document.getElementById('ef-auto-num-btn').addEventListener('click', async () => {
    const res = await api('/api/evidence/next-number');
    document.getElementById('ef-number').value = res.evidence_number;
  });
  document.getElementById('cancel-edit-ev-btn').addEventListener('click', () => switchView('evidence-list'));
  document.getElementById('ef-photo-input').addEventListener('change', async (e) => {
    for (const file of e.target.files) {
      try {
        const dataUrl = await fileToDataUrl(file);
        state.evFormNewPhotos.push({ dataUrl, caption: file.name.replace(/\.[^.]+$/, '') });
      } catch (err) {
        toast(err.message, 'error');
      }
    }
    e.target.value = '';
    renderEvidenceFormPhotos();
  });

  document.getElementById('evidence-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const editId = document.getElementById('ef-id').value;
      const basePayload = {
        evidence_number: document.getElementById('ef-number').value.trim(),
        category: document.getElementById('ef-category').value,
        item_name: document.getElementById('ef-item-name').value.trim(),
        quantity: document.getElementById('ef-quantity').value.trim() || '1',
        serial_number: document.getElementById('ef-serial').value.trim(),
        status: document.getElementById('ef-status').value,
        report_id: document.getElementById('ef-report-id').value || null,
        suspect_id: document.getElementById('ef-suspect-id').value || null,
        seized_from_name: document.getElementById('ef-seized-from').value.trim(),
        seized_location: document.getElementById('ef-seized-loc').value.trim(),
        storage_location: document.getElementById('ef-storage-loc').value.trim(),
        description: document.getElementById('ef-desc').value.trim(),
      };

      if (editId) {
        await api(`/api/evidence/${editId}`, {
          method: 'PUT',
          body: {
            ...basePayload,
            new_photos: state.evFormNewPhotos,
            remove_photo_ids: state.evFormRemovedPhotoIds,
          },
        });
        toast('證物資料已更新！', 'success');
      } else {
        await api('/api/evidence', {
          method: 'POST',
          body: {
            ...basePayload,
            photos: state.evFormNewPhotos,
          },
        });
        toast('證物登記完成！', 'success');
      }
      await switchView('evidence-list');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Evidence list filters
  document.getElementById('evidence-search').addEventListener('input', loadAndRenderEvidence);
  document.getElementById('evidence-cat-filter').addEventListener('change', loadAndRenderEvidence);
  document.getElementById('evidence-status-filter').addEventListener('change', loadAndRenderEvidence);
  document.getElementById('goto-reg-ev-btn').addEventListener('click', () => switchView('register-evidence'));

  // Gangs
  document.getElementById('gangs-search').addEventListener('input', loadAndRenderGangs);
  document.getElementById('add-gang-btn').addEventListener('click', () => openGangFormModal(null));

  // Members
  document.getElementById('add-member-btn').addEventListener('click', () => openMemberFormModal(null));
}

async function init() {
  initClock();
  bindEvents();
  try {
    const res = await api('/api/auth/me');
    state.user = res.user;
    showApp();
    await syncAllData();
    await switchView('reports');
  } catch {
    showLogin();
  }
}

init();
