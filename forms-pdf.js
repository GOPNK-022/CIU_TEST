(function () {
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayStr() {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  function blobToCompressedDataUrl(blob, maxDim = 1200, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('讀取圖片失敗'));
      reader.onload = () => {
        const rawUrl = reader.result;
        if (typeof rawUrl !== 'string' || rawUrl.startsWith('data:image/gif')) {
          resolve(rawUrl);
          return;
        }
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch {
            resolve(rawUrl);
          }
        };
        img.onerror = () => resolve(rawUrl);
        img.src = rawUrl;
      };
      reader.readAsDataURL(blob);
    });
  }

  async function urlToDataUrl(url) {
    if (!url || url.startsWith('data:')) return url;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => resolve(url);
        reader.readAsDataURL(blob);
      });
    } catch {
      return url;
    }
  }

  const SSE_SITE_NATURES = [
    '一般住宅 Residential Property',
    '商業場所 Commercial Property',
    '工業設施 Industrial Facility',
    '倉儲設施 Storage Facility',
    '公共場所 Public Area',
    '其他 Other',
    '涉嫌涉及不法活動之場所 Suspected Criminal Activity Site',
  ];

  const SSE_EVIDENCE_TYPES = [
    '文件資料 Documents',
    '影像資料 Photographic Evidence',
    '影音紀錄 Audio / Video Records',
    '數位資料 Digital Evidence',
    '實體證物 Physical Evidence',
    '人員陳述 Statements',
    '其他 Other',
  ];

  const SSE_CONFIDENCE_LEVELS = [
    '高度可信 High Confidence',
    '中度可信 Moderate Confidence',
    '低度可信 Low Confidence',
    '資訊不足 Insufficient Information',
  ];

  const SSE_FOLLOWUP_OPTIONS = [
    '納入既有案件卷宗',
    '交由情報分析人員進一步研判',
    '進一步查證相關情報',
    '移交相關權責單位',
    '呈報部門首長',
    '暫予存查',
    '其他',
  ];

  const SSE_REVIEW_DECISIONS = [
    '審核通過 Approved',
    '退回補正 Returned for Revision',
    '待進一步查證 Pending Verification',
    '呈報部門首長 Referred to Department Head',
    '移交情報分析單位 Referred for Intelligence Analysis',
  ];

  const AAR_OP_TYPES = [
    '臥底勤務 Undercover Operation',
    '偽裝勤務 Covert Operation',
    '情報蒐集 Intelligence Collection',
    '其他勤務 Other',
  ];

  const AAR_INVOLVED_ITEMS = [
    '未涉及不法活動',
    '涉及不法活動',
    '取得不法所得',
    '接觸調查對象',
    '取得具情報價值之資料',
    '遭執法人員拘留或逮捕',
    '涉及武力使用',
    '發生身分暴露或安全疑慮',
    '其他特殊事件',
  ];

  const AAR_LE_CONTACT_TYPES = [
    '無接觸紀錄',
    '一般接觸',
    '攔查',
    '拘留',
    '逮捕',
    '案件移交 CIU',
    '其他',
  ];

  const AAR_REVIEW_DECISIONS = [
    '審核通過 Approved',
    '退回補正 Returned for Revision',
    '待進一步審查 Pending Further Review',
    '呈報部門首長 Referred to Department Head',
  ];

  function createDefaultSse(defaults = {}) {
    return {
      general: {
        report_no: defaults.report_no || '',
        case_no: defaults.case_no || '',
        aar_no: '',
        op_name: '',
        officer: defaults.officer || '',
        badge: defaults.badge || '',
        col_date: todayStr(),
        col_time: '',
        submit_date: todayStr(),
        supervisor: '',
      },
      site: {
        designation: '',
        name: '',
        location: '',
        classification: '',
        individuals: '',
        orgs: '',
        cases: defaults.case_no || '',
        natures: [],
      },
      purpose: '',
      observations: [
        { code: '01', time: '', matter: '', attachment: '', attachment_image: '' },
        { code: '02', time: '', matter: '', attachment: '', attachment_image: '' },
        { code: '03', time: '', matter: '', attachment: '', attachment_image: '' },
      ],
      obs_notes: '',
      linked_entities: [
        { code: '01', name: '', org: '', relation: '', status: '' },
        { code: '02', name: '', org: '', relation: '', status: '' },
        { code: '03', name: '', org: '', relation: '', status: '' },
      ],
      intel_records: [
        { code: 'SSE-01', name: '', summary: '', time: '', att_no: '', status: '' },
        { code: 'SSE-02', name: '', summary: '', time: '', att_no: '', status: '' },
        { code: 'SSE-03', name: '', summary: '', time: '', att_no: '', status: '' },
      ],
      evidence_types: [],
      custody_notes: '',
      assessment: {
        confirmed: '',
        unverified: '',
        analytical: '',
        confidence: '',
        confidence_reason: '',
      },
      relevance_rows: [
        { case_no: '', case_name: '', desc: '' },
        { case_no: '', case_name: '', desc: '' },
      ],
      other_dept: '否',
      other_dept_name: '',
      followup_actions: [],
      followup_reason: '',
      attachments: [
        { code: 'SSE-A01', type: '', desc: '', datetime: '' },
        { code: 'SSE-A02', type: '', desc: '', datetime: '' },
        { code: 'SSE-A03', type: '', desc: '', datetime: '' },
      ],
      certification: {
        signer: defaults.officer || '',
        badge: defaults.badge || '',
        signed_at: '',
      },
      review: {
        decisions: [],
        comments: '',
        reviewer: '',
        reviewed_at: '',
      },
    };
  }

  function createDefaultAar(defaults = {}) {
    return {
      general: {
        report_no: defaults.report_no || '',
        case_no: defaults.case_no || '',
        op_name: '',
        officer: defaults.officer || '',
        badge: defaults.badge || '',
        op_date: todayStr(),
        start_time: '',
        end_time: '',
        submit_date: todayStr(),
        supervisor: '',
      },
      op_types: [],
      involved_items: [],
      summary: '',
      chronology: [
        { time: '', location: '', persons: '', details: '' },
        { time: '', location: '', persons: '', details: '' },
        { time: '', location: '', persons: '', details: '' },
        { time: '', location: '', persons: '', details: '' },
      ],
      unlawful: {
        datetime: '',
        location: '',
        activity: '',
        persons: '',
        participation: '',
        details: '',
        outcome: '',
        case_no: '',
        notes: '',
      },
      proceeds: [
        { code: '01', name: '', qty_amount: '', time: '', att_no: '', att_image: '', status: '' },
        { code: '02', name: '', qty_amount: '', time: '', att_no: '', att_image: '', status: '' },
        { code: '03', name: '', qty_amount: '', time: '', att_no: '', att_image: '', status: '' },
      ],
      proceeds_custody: '',
      le_contact: {
        types: [],
        agency: '',
        officers: '',
        case_no: '',
        details: '',
      },
      safety: {
        use_of_force: '否',
        casualties: '否',
        compromised: '否',
        details: '',
      },
      intel_obtained: {
        details: '',
        submit_sse: '否',
        sse_report_no: '',
      },
      followup: '',
      attachments: [
        { code: 'A-01', name: '', desc: '' },
        { code: 'A-02', name: '', desc: '' },
        { code: 'A-03', name: '', desc: '' },
      ],
      certification: {
        signer: defaults.officer || '',
        badge: defaults.badge || '',
        signed_at: '',
      },
      review: {
        decisions: [],
        comments: '',
        reviewer: '',
        reviewed_at: '',
      },
    };
  }

  function mergeDeep(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    const out = Array.isArray(base) ? [...saved] : { ...base };
    if (!Array.isArray(base)) {
      for (const k of Object.keys(base)) {
        if (saved[k] !== undefined) {
          if (Array.isArray(base[k])) {
            out[k] = Array.isArray(saved[k]) ? saved[k] : base[k];
          } else if (base[k] && typeof base[k] === 'object') {
            out[k] = mergeDeep(base[k], saved[k]);
          } else {
            out[k] = saved[k];
          }
        }
      }
    }
    return out;
  }

  function cbListHtml(cls, options, selected = []) {
    const set = new Set(selected || []);
    return `<div class="doc-cb-grid">${options
      .map(
        (opt) => `
        <label class="doc-cb-item">
          <input type="checkbox" class="${cls}" value="${esc(opt)}" ${set.has(opt) ? 'checked' : ''} />
          <span>${esc(opt)}</span>
        </label>`
      )
      .join('')}</div>`;
  }

  function radioPairHtml(name, currentVal) {
    return `
      <span class="doc-radio-group">
        <label><input type="radio" name="${esc(name)}" value="否" ${currentVal !== '是' ? 'checked' : ''} /> 否</label>
        <label><input type="radio" name="${esc(name)}" value="是" ${currentVal === '是' ? 'checked' : ''} /> 是</label>
      </span>
    `;
  }

  function renderCellHtml(c, row = {}) {
    if (c.type === 'image_text') {
      const imgVal = row[c.imageKey] || '';
      return `
        <td class="doc-img-cell">
          <div class="doc-img-input-row">
            <input type="text" data-col="${c.key}" value="${esc(row[c.key] || '')}" placeholder="輸入編號/說明或 Ctrl+V 貼圖" />
            <label class="btn btn-ghost btn-xs doc-img-pick" title="選擇圖片上傳">
              📷
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="doc-cell-file" hidden />
            </label>
          </div>
          <input type="hidden" data-img-col="${c.imageKey}" value="${esc(imgVal)}" />
          <div class="doc-cell-preview ${imgVal ? '' : 'hidden'}">
            <img src="${esc(imgVal)}" />
            <button type="button" class="btn btn-danger-outline btn-xs doc-cell-img-rm">✕ 移除圖片</button>
          </div>
        </td>
      `;
    }
    return `<td><input type="text" data-col="${c.key}" value="${esc(row[c.key] || '')}" placeholder="${esc(c.placeholder || '')}" /></td>`;
  }

  function renderDynamicTable(tableId, columns, rows, prefixBase = '') {
    const head = columns.map((c) => `<th>${esc(c.label)}</th>`).join('') + '<th style="width:48px;">刪</th>';
    const body = (rows || [])
      .map(
        (row) => `
        <tr class="doc-dyn-row">
          ${columns.map((c) => renderCellHtml(c, row)).join('')}
          <td><button type="button" class="btn btn-danger-outline btn-xs doc-del-row">✕</button></td>
        </tr>`
      )
      .join('');
    return `
      <div class="doc-table-wrap" data-dyn-table="${tableId}" data-prefix="${esc(prefixBase)}">
        <table class="doc-edit-table">
          <thead><tr>${head}</tr></thead>
          <tbody>${body}</tbody>
        </table>
        <button type="button" class="btn btn-ghost btn-xs doc-add-row" style="margin-top:6px;">+ 新增一列</button>
      </div>
    `;
  }

  function setCellImage(cellEl, dataUrl) {
    const hiddenInp = cellEl.querySelector('input[data-img-col]');
    const preview = cellEl.querySelector('.doc-cell-preview');
    const img = preview?.querySelector('img');
    if (!hiddenInp || !preview || !img) return;
    hiddenInp.value = dataUrl || '';
    img.src = dataUrl || '';
    preview.classList.toggle('hidden', !dataUrl);
  }

  function bindDynamicTables(container, tableConfigs) {
    container.querySelectorAll('.doc-add-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wrap = btn.closest('[data-dyn-table]');
        const key = wrap.dataset.dynTable;
        const cfg = tableConfigs[key];
        const tbody = wrap.querySelector('tbody');
        const nextIdx = tbody.querySelectorAll('tr').length + 1;
        const prefix = wrap.dataset.prefix || '';
        const tr = document.createElement('tr');
        tr.className = 'doc-dyn-row';
        tr.innerHTML =
          cfg.columns
            .map((c, idx) => {
              const rowInit = {};
              if (idx === 0 && c.key === 'code') {
                rowInit[c.key] = prefix ? `${prefix}${String(nextIdx).padStart(2, '0')}` : String(nextIdx).padStart(2, '0');
              }
              return renderCellHtml(c, rowInit);
            })
            .join('') + `<td><button type="button" class="btn btn-danger-outline btn-xs doc-del-row">✕</button></td>`;
        tbody.appendChild(tr);
      });
    });

    container.addEventListener('click', (e) => {
      const del = e.target.closest('.doc-del-row');
      if (del) {
        const tbody = del.closest('tbody');
        if (tbody.querySelectorAll('tr').length > 1) {
          del.closest('tr').remove();
        }
        return;
      }
      const rmImg = e.target.closest('.doc-cell-img-rm');
      if (rmImg) {
        const cell = rmImg.closest('.doc-img-cell');
        if (cell) setCellImage(cell, '');
      }
    });

    container.addEventListener('change', async (e) => {
      const fileInp = e.target.closest('.doc-cell-file');
      if (!fileInp || !fileInp.files?.[0]) return;
      const cell = fileInp.closest('.doc-img-cell');
      try {
        const dataUrl = await blobToCompressedDataUrl(fileInp.files[0]);
        setCellImage(cell, dataUrl);
      } catch {
        // ignore
      }
      fileInp.value = '';
    });

    container.addEventListener('paste', async (e) => {
      const cell = e.target.closest('.doc-img-cell');
      if (!cell) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          e.preventDefault();
          const blob = item.getAsFile();
          if (blob) {
            const dataUrl = await blobToCompressedDataUrl(blob);
            setCellImage(cell, dataUrl);
          }
          break;
        }
      }
    });
  }

  function readDynamicTable(container, tableId) {
    const wrap = container.querySelector(`[data-dyn-table="${tableId}"]`);
    if (!wrap) return [];
    const rows = [];
    wrap.querySelectorAll('tbody tr').forEach((tr) => {
      const obj = {};
      tr.querySelectorAll('input[data-col]').forEach((inp) => {
        obj[inp.dataset.col] = inp.value.trim();
      });
      tr.querySelectorAll('input[data-img-col]').forEach((inp) => {
        obj[inp.dataset.imgCol] = inp.value;
      });
      rows.push(obj);
    });
    return rows;
  }

  /* ==================== SSE EDITOR ==================== */
  const SSE_TABLES = {
    observations: {
      columns: [
        { key: 'code', label: '編號' },
        { key: 'time', label: '觀察時間' },
        { key: 'matter', label: '觀察事項' },
        { key: 'attachment', label: '相關佐證附件（可打字或貼圖）', type: 'image_text', imageKey: 'attachment_image' },
      ],
    },
    linked_entities: {
      columns: [
        { key: 'code', label: '編號' },
        { key: 'name', label: '姓名／代號' },
        { key: 'org', label: '所屬組織' },
        { key: 'relation', label: '已知關聯事項' },
        { key: 'status', label: '查證狀態' },
      ],
    },
    intel_records: {
      columns: [
        { key: 'code', label: '編號' },
        { key: 'name', label: '情報／物品名稱' },
        { key: 'summary', label: '內容摘要' },
        { key: 'time', label: '取得時間' },
        { key: 'att_no', label: '附件編號' },
        { key: 'status', label: '處置狀態' },
      ],
    },
    relevance_rows: {
      columns: [
        { key: 'case_no', label: '相關案件編號' },
        { key: 'case_name', label: '案件名稱' },
        { key: 'desc', label: '關聯性說明' },
      ],
    },
    attachments: {
      columns: [
        { key: 'code', label: '附件編號' },
        { key: 'type', label: '附件類型' },
        { key: 'desc', label: '內容說明' },
        { key: 'datetime', label: '紀錄日期及時間' },
      ],
    },
  };

  function renderSseEditor(container, rawData, defaults = {}) {
    const d = mergeDeep(createDefaultSse(defaults), rawData);
    container.innerHTML = `
      <div class="doc-editor-header">
        <div>
          <strong>SENSITIVE SITE EXPLOITATION REPORT (SSE) · 敏感地點情報蒐集報告</strong>
          <div style="font-size:12px;color:var(--text-muted);">文件代碼：CIU-SSE-SAMPLE ｜ 填報說明：請據實填寫；不適用欄位註明 N/A</div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">壹、基本資料 | GENERAL INFORMATION</div>
        <div class="form-grid">
          <div class="field"><label>報告編號 Report No.</label><input data-sse="general.report_no" value="${esc(d.general.report_no)}" /></div>
          <div class="field"><label>案件編號 Case No.</label><input data-sse="general.case_no" value="${esc(d.general.case_no)}" /></div>
          <div class="field"><label>關聯 AAR 編號 Associated AAR No.</label><input data-sse="general.aar_no" value="${esc(d.general.aar_no)}" /></div>
          <div class="field"><label>勤務代號 Operation Name</label><input data-sse="general.op_name" value="${esc(d.general.op_name)}" /></div>
          <div class="field"><label>填報人員 Reporting Officer</label><input data-sse="general.officer" value="${esc(d.general.officer)}" /></div>
          <div class="field"><label>警務編號 Badge No.</label><input data-sse="general.badge" value="${esc(d.general.badge)}" /></div>
          <div class="field"><label>情報取得日期 Collection Date</label><input data-sse="general.col_date" value="${esc(d.general.col_date)}" /></div>
          <div class="field"><label>情報取得時間 Collection Time</label><input data-sse="general.col_time" value="${esc(d.general.col_time)}" /></div>
          <div class="field"><label>報告日期 Date of Submission</label><input data-sse="general.submit_date" value="${esc(d.general.submit_date)}" /></div>
          <div class="field"><label>直屬主管 Supervising Officer</label><input data-sse="general.supervisor" value="${esc(d.general.supervisor)}" /></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">貳、敏感地點基本資料 | SITE IDENTIFICATION</div>
        <div class="form-grid">
          <div class="field"><label>地點代號 Site Designation</label><input data-sse="site.designation" value="${esc(d.site.designation)}" /></div>
          <div class="field"><label>地點名稱 Site Name</label><input data-sse="site.name" value="${esc(d.site.name)}" /></div>
          <div class="field"><label>地理位置 Location</label><input data-sse="site.location" value="${esc(d.site.location)}" /></div>
          <div class="field"><label>地點類型 Site Classification</label><input data-sse="site.classification" value="${esc(d.site.classification)}" /></div>
          <div class="field"><label>已知關聯人員 Associated Individuals</label><input data-sse="site.individuals" value="${esc(d.site.individuals)}" /></div>
          <div class="field"><label>已知關聯組織 Associated Organizations</label><input data-sse="site.orgs" value="${esc(d.site.orgs)}" /></div>
          <div class="field col-span-2"><label>相關案件 Associated Cases</label><input data-sse="site.cases" value="${esc(d.site.cases)}" /></div>
          <div class="field col-span-2">
            <label>地點性質</label>
            ${cbListHtml('sse-nature-cb', SSE_SITE_NATURES, d.site.natures)}
          </div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">參、報告目的 | PURPOSE OF REPORT</div>
        <textarea rows="3" data-sse="purpose" placeholder="請敘述本次情報蒐集之目的、案件背景及該地點與相關調查之關聯">${esc(d.purpose)}</textarea>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">肆、現場觀察紀錄 | SITE OBSERVATIONS（相關佐證附件欄可直接打字，或點輸入框按 Ctrl+V 貼上／點擊 📷 上傳圖片）</div>
        ${renderDynamicTable('observations', SSE_TABLES.observations.columns, d.observations, '')}
        <div class="field mt-sm"><label>補充說明</label><textarea rows="2" data-sse="obs_notes">${esc(d.obs_notes)}</textarea></div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">伍、關聯人員及組織紀錄 | ASSOCIATED INDIVIDUALS AND ORGANIZATIONS</div>
        ${renderDynamicTable('linked_entities', SSE_TABLES.linked_entities.columns, d.linked_entities, '')}
        <div style="font-size:12px;color:var(--text-muted);margin-top:6px;">尚未確認之人員身分或組織關係，應明確標示為待查證，不得逕行認定為犯罪事實。</div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">陸、情報及證物紀錄 | INTELLIGENCE AND EVIDENCE RECORD</div>
        ${renderDynamicTable('intel_records', SSE_TABLES.intel_records.columns, d.intel_records, 'SSE-')}
        <div class="field mt-sm"><label>情報及證物類別</label>${cbListHtml('sse-evtype-cb', SSE_EVIDENCE_TYPES, d.evidence_types)}</div>
        <div class="field mt-sm"><label>證物保管及移交紀錄</label><textarea rows="2" data-sse="custody_notes">${esc(d.custody_notes)}</textarea></div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">柒、情報研判 | INTELLIGENCE ASSESSMENT</div>
        <div class="field"><label>A. 已確認情報 Confirmed Information（已有充分佐證支持之客觀事實）</label><textarea rows="2" data-sse="assessment.confirmed">${esc(d.assessment.confirmed)}</textarea></div>
        <div class="field mt-sm"><label>B. 尚待查證情報 Unverified Information（單一來源或仍存疑義之情報）</label><textarea rows="2" data-sse="assessment.unverified">${esc(d.assessment.unverified)}</textarea></div>
        <div class="field mt-sm"><label>C. 綜合研判 Analytical Assessment（與既有案件之關聯、依據及限制）</label><textarea rows="2" data-sse="assessment.analytical">${esc(d.assessment.analytical)}</textarea></div>
        <div class="field mt-sm">
          <label>D. 研判可信程度 Assessment Confidence</label>
          <div class="doc-cb-grid">${SSE_CONFIDENCE_LEVELS.map(
            (lv) => `<label class="doc-cb-item"><input type="radio" name="sse-confidence" value="${esc(lv)}" ${d.assessment.confidence === lv ? 'checked' : ''} /><span>${esc(lv)}</span></label>`
          ).join('')}</div>
        </div>
        <div class="field mt-sm"><label>研判理由</label><textarea rows="2" data-sse="assessment.confidence_reason">${esc(d.assessment.confidence_reason)}</textarea></div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">捌、案件關聯性 | CASE RELEVANCE</div>
        ${renderDynamicTable('relevance_rows', SSE_TABLES.relevance_rows.columns, d.relevance_rows, '')}
        <div class="form-grid mt-sm">
          <div class="field"><label>是否涉及其他部門權責</label>${radioPairHtml('sse-other-dept', d.other_dept)}</div>
          <div class="field"><label>相關部門名稱</label><input data-sse="other_dept_name" value="${esc(d.other_dept_name)}" placeholder="若勾選「是」請填寫" /></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">玖、後續處置建議 | RECOMMENDED FOLLOW-UP</div>
        ${cbListHtml('sse-followup-cb', SSE_FOLLOWUP_OPTIONS, d.followup_actions)}
        <div class="field mt-sm"><label>建議事項及理由</label><textarea rows="2" data-sse="followup_reason">${esc(d.followup_reason)}</textarea></div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">拾、附件清冊 | ATTACHMENTS</div>
        ${renderDynamicTable('attachments', SSE_TABLES.attachments.columns, d.attachments, 'SSE-A')}
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">拾壹、填報人員聲明 | OFFICER CERTIFICATION</div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">本人確認本報告所載情報及相關紀錄均依實際取得之資料據實填報，並已明確區分客觀事實、未經查證資訊及個人研判，未有故意隱匿、變造或不實登載之情事。</div>
        <div class="form-grid">
          <div class="field"><label>填報人員簽署</label><input data-sse="certification.signer" value="${esc(d.certification.signer)}" /></div>
          <div class="field"><label>警務編號</label><input data-sse="certification.badge" value="${esc(d.certification.badge)}" /></div>
          <div class="field col-span-2"><label>簽署日期及時間</label><input data-sse="certification.signed_at" value="${esc(d.certification.signed_at)}" /></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">拾貳、主管審核 | SUPERVISORY REVIEW</div>
        ${cbListHtml('sse-review-cb', SSE_REVIEW_DECISIONS, d.review.decisions)}
        <div class="field mt-sm"><label>主管審核意見</label><textarea rows="2" data-sse="review.comments">${esc(d.review.comments)}</textarea></div>
        <div class="form-grid mt-sm">
          <div class="field"><label>審核主管簽署</label><input data-sse="review.reviewer" value="${esc(d.review.reviewer)}" /></div>
          <div class="field"><label>審核日期及時間</label><input data-sse="review.reviewed_at" value="${esc(d.review.reviewed_at)}" /></div>
        </div>
      </div>
    `;
    bindDynamicTables(container, SSE_TABLES);
  }

  function readSseEditor(container) {
    const out = createDefaultSse();
    container.querySelectorAll('[data-sse]').forEach((el) => {
      const parts = el.dataset.sse.split('.');
      if (parts.length === 1) out[parts[0]] = el.value;
      else if (parts.length === 2) out[parts[0]][parts[1]] = el.value;
    });
    out.site.natures = [...container.querySelectorAll('.sse-nature-cb:checked')].map((x) => x.value);
    out.evidence_types = [...container.querySelectorAll('.sse-evtype-cb:checked')].map((x) => x.value);
    out.followup_actions = [...container.querySelectorAll('.sse-followup-cb:checked')].map((x) => x.value);
    out.review.decisions = [...container.querySelectorAll('.sse-review-cb:checked')].map((x) => x.value);
    out.assessment.confidence = container.querySelector('input[name="sse-confidence"]:checked')?.value || '';
    out.other_dept = container.querySelector('input[name="sse-other-dept"]:checked')?.value || '否';
    out.observations = readDynamicTable(container, 'observations');
    out.linked_entities = readDynamicTable(container, 'linked_entities');
    out.intel_records = readDynamicTable(container, 'intel_records');
    out.relevance_rows = readDynamicTable(container, 'relevance_rows');
    out.attachments = readDynamicTable(container, 'attachments');
    return out;
  }

  /* ==================== AAR EDITOR ==================== */
  const AAR_TABLES = {
    chronology: {
      columns: [
        { key: 'time', label: '時間' },
        { key: 'location', label: '地點' },
        { key: 'persons', label: '涉及人員' },
        { key: 'details', label: '事件經過' },
      ],
    },
    proceeds: {
      columns: [
        { key: 'code', label: '編號' },
        { key: 'name', label: '物品名稱' },
        { key: 'qty_amount', label: '數量／金額' },
        { key: 'time', label: '取得時間' },
        { key: 'att_no', label: '影像附件編號（可打字或貼圖）', type: 'image_text', imageKey: 'att_image' },
        { key: 'status', label: '處置狀態' },
      ],
    },
    attachments: {
      columns: [
        { key: 'code', label: '附件編號' },
        { key: 'name', label: '附件名稱' },
        { key: 'desc', label: '內容說明' },
      ],
    },
  };

  function renderAarEditor(container, rawData, defaults = {}) {
    const d = mergeDeep(createDefaultAar(defaults), rawData);
    container.innerHTML = `
      <div class="doc-editor-header">
        <div>
          <strong>AFTER ACTION REPORT (AAR) · 勤務行動後報告</strong>
          <div style="font-size:12px;color:var(--text-muted);">文件代碼：CIU-AAR-SAMPLE ｜ 填報說明：請據實填寫；不適用欄位註明 N/A</div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">壹、基本資料 | GENERAL INFORMATION</div>
        <div class="form-grid">
          <div class="field"><label>報告編號 Report No.</label><input data-aar="general.report_no" value="${esc(d.general.report_no)}" /></div>
          <div class="field"><label>案件編號 Case No.</label><input data-aar="general.case_no" value="${esc(d.general.case_no)}" /></div>
          <div class="field"><label>勤務代號 Operation Name</label><input data-aar="general.op_name" value="${esc(d.general.op_name)}" /></div>
          <div class="field"><label>填報人員 Reporting Officer</label><input data-aar="general.officer" value="${esc(d.general.officer)}" /></div>
          <div class="field"><label>警務編號 Badge No.</label><input data-aar="general.badge" value="${esc(d.general.badge)}" /></div>
          <div class="field"><label>勤務日期 Operation Date</label><input data-aar="general.op_date" value="${esc(d.general.op_date)}" /></div>
          <div class="field"><label>勤務開始時間 Start Time</label><input data-aar="general.start_time" value="${esc(d.general.start_time)}" /></div>
          <div class="field"><label>勤務結束時間 End Time</label><input data-aar="general.end_time" value="${esc(d.general.end_time)}" /></div>
          <div class="field"><label>報告日期 Date of Submission</label><input data-aar="general.submit_date" value="${esc(d.general.submit_date)}" /></div>
          <div class="field"><label>直屬主管 Supervising Officer</label><input data-aar="general.supervisor" value="${esc(d.general.supervisor)}" /></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">貳、勤務執行情形 | OPERATION STATUS</div>
        <div class="field"><label>勤務類別</label>${cbListHtml('aar-optype-cb', AAR_OP_TYPES, d.op_types)}</div>
        <div class="field mt-sm"><label>本日勤務涉及事項</label>${cbListHtml('aar-involved-cb', AAR_INVOLVED_ITEMS, d.involved_items)}</div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">參、勤務摘要 | EXECUTIVE SUMMARY</div>
        <textarea rows="3" data-aar="summary" placeholder="請簡要敘述本日勤務目的、執行情形、主要事件及勤務成果">${esc(d.summary)}</textarea>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">肆、勤務事件紀錄 | CHRONOLOGY OF EVENTS</div>
        ${renderDynamicTable('chronology', AAR_TABLES.chronology.columns, d.chronology, '')}
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">伍、涉及不法活動紀錄 | INVOLVEMENT IN UNLAWFUL ACTIVITIES</div>
        <div class="form-grid">
          <div class="field"><label>事件日期及時間</label><input data-aar="unlawful.datetime" value="${esc(d.unlawful.datetime)}" placeholder="如無請填 N/A" /></div>
          <div class="field"><label>事件地點</label><input data-aar="unlawful.location" value="${esc(d.unlawful.location)}" /></div>
          <div class="field"><label>涉及之不法活動</label><input data-aar="unlawful.activity" value="${esc(d.unlawful.activity)}" /></div>
          <div class="field"><label>涉及人員</label><input data-aar="unlawful.persons" value="${esc(d.unlawful.persons)}" /></div>
          <div class="field"><label>填報人員之參與情形</label><input data-aar="unlawful.participation" value="${esc(d.unlawful.participation)}" /></div>
          <div class="field"><label>相關事件經過</label><input data-aar="unlawful.details" value="${esc(d.unlawful.details)}" /></div>
          <div class="field"><label>事件最終結果</label><input data-aar="unlawful.outcome" value="${esc(d.unlawful.outcome)}" /></div>
          <div class="field"><label>相關案件編號</label><input data-aar="unlawful.case_no" value="${esc(d.unlawful.case_no)}" /></div>
          <div class="field col-span-2"><label>補充說明</label><textarea rows="2" data-aar="unlawful.notes">${esc(d.unlawful.notes)}</textarea></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">陸、不法所得及證物紀錄 | ILLICIT PROCEEDS AND EVIDENCE（影像附件欄可直接打字，或點輸入框按 Ctrl+V 貼上／點擊 📷 上傳圖片）</div>
        ${renderDynamicTable('proceeds', AAR_TABLES.proceeds.columns, d.proceeds, '')}
        <div class="field mt-sm"><label>物品移交及保管情形</label><textarea rows="2" data-aar="proceeds_custody">${esc(d.proceeds_custody)}</textarea></div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">柒、與執法人員接觸紀錄 | LAW ENFORCEMENT CONTACT</div>
        ${cbListHtml('aar-le-cb', AAR_LE_CONTACT_TYPES, d.le_contact.types)}
        <div class="form-grid mt-sm">
          <div class="field"><label>涉及執法機關</label><input data-aar="le_contact.agency" value="${esc(d.le_contact.agency)}" /></div>
          <div class="field"><label>涉及執法人員</label><input data-aar="le_contact.officers" value="${esc(d.le_contact.officers)}" /></div>
          <div class="field col-span-2"><label>相關案件編號</label><input data-aar="le_contact.case_no" value="${esc(d.le_contact.case_no)}" /></div>
          <div class="field col-span-2"><label>事件經過及處置結果</label><textarea rows="2" data-aar="le_contact.details">${esc(d.le_contact.details)}</textarea></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">捌、武力使用及勤務安全事件 | USE OF FORCE AND SAFETY INCIDENTS</div>
        <div class="form-grid">
          <div class="field"><label>是否涉及武力使用</label>${radioPairHtml('aar-force', d.safety.use_of_force)}</div>
          <div class="field"><label>是否發生人員傷亡</label>${radioPairHtml('aar-casualties', d.safety.casualties)}</div>
          <div class="field col-span-2"><label>是否發生臥底身分暴露或其他勤務安全疑慮</label>${radioPairHtml('aar-compromised', d.safety.compromised)}</div>
          <div class="field col-span-2"><label>相關事件說明</label><textarea rows="2" data-aar="safety.details">${esc(d.safety.details)}</textarea></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">玖、情報取得情形 | INTELLIGENCE OBTAINED</div>
        <textarea rows="3" data-aar="intel_obtained.details" placeholder="請記載本日取得之情報、情報來源類別、可信程度及相關佐證資料，並區分已確認事實與尚待查證事項">${esc(d.intel_obtained.details)}</textarea>
        <div class="form-grid mt-sm">
          <div class="field"><label>是否另行提交 SSE 報告</label>${radioPairHtml('aar-submit-sse', d.intel_obtained.submit_sse)}</div>
          <div class="field"><label>SSE 報告編號</label><input data-aar="intel_obtained.sse_report_no" value="${esc(d.intel_obtained.sse_report_no)}" /></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">拾、後續追蹤及建議事項 | FOLLOW-UP AND RECOMMENDATIONS</div>
        <textarea rows="3" data-aar="followup" placeholder="請敘述尚待查證之事項、待處理案件、勤務行政缺失及其他應由主管研議之事項">${esc(d.followup)}</textarea>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">拾壹、附件清冊 | ATTACHMENTS</div>
        ${renderDynamicTable('attachments', AAR_TABLES.attachments.columns, d.attachments, 'A-')}
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">拾貳、填報人員聲明 | OFFICER CERTIFICATION</div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">本人確認本報告所載事項均依實際勤務情形據實填報，未有故意隱匿、遺漏、變造或不實登載之情事，並願依相關規章接受查核。</div>
        <div class="form-grid">
          <div class="field"><label>填報人員簽署</label><input data-aar="certification.signer" value="${esc(d.certification.signer)}" /></div>
          <div class="field"><label>警務編號</label><input data-aar="certification.badge" value="${esc(d.certification.badge)}" /></div>
          <div class="field col-span-2"><label>簽署日期及時間</label><input data-aar="certification.signed_at" value="${esc(d.certification.signed_at)}" /></div>
        </div>
      </div>

      <div class="doc-sec">
        <div class="doc-sec-title">拾參、主管審核 | SUPERVISORY REVIEW</div>
        ${cbListHtml('aar-review-cb', AAR_REVIEW_DECISIONS, d.review.decisions)}
        <div class="field mt-sm"><label>主管審核意見</label><textarea rows="2" data-aar="review.comments">${esc(d.review.comments)}</textarea></div>
        <div class="form-grid mt-sm">
          <div class="field"><label>審核主管簽署</label><input data-aar="review.reviewer" value="${esc(d.review.reviewer)}" /></div>
          <div class="field"><label>審核日期及時間</label><input data-aar="review.reviewed_at" value="${esc(d.review.reviewed_at)}" /></div>
        </div>
      </div>
    `;
    bindDynamicTables(container, AAR_TABLES);
  }

  function readAarEditor(container) {
    const out = createDefaultAar();
    container.querySelectorAll('[data-aar]').forEach((el) => {
      const parts = el.dataset.aar.split('.');
      if (parts.length === 1) out[parts[0]] = el.value;
      else if (parts.length === 2) out[parts[0]][parts[1]] = el.value;
    });
    out.op_types = [...container.querySelectorAll('.aar-optype-cb:checked')].map((x) => x.value);
    out.involved_items = [...container.querySelectorAll('.aar-involved-cb:checked')].map((x) => x.value);
    out.le_contact.types = [...container.querySelectorAll('.aar-le-cb:checked')].map((x) => x.value);
    out.review.decisions = [...container.querySelectorAll('.aar-review-cb:checked')].map((x) => x.value);
    out.safety.use_of_force = container.querySelector('input[name="aar-force"]:checked')?.value || '否';
    out.safety.casualties = container.querySelector('input[name="aar-casualties"]:checked')?.value || '否';
    out.safety.compromised = container.querySelector('input[name="aar-compromised"]:checked')?.value || '否';
    out.intel_obtained.submit_sse = container.querySelector('input[name="aar-submit-sse"]:checked')?.value || '否';
    out.chronology = readDynamicTable(container, 'chronology');
    out.proceeds = readDynamicTable(container, 'proceeds');
    out.attachments = readDynamicTable(container, 'attachments');
    return out;
  }

  /* ==================== OFFICIAL WORD-LAYOUT PRINT / PDF / WORD (.doc) RENDERER ==================== */
  function checksLine(options, selected = []) {
    const set = new Set(selected || []);
    return options.map((opt) => `${set.has(opt) ? '☑' : '☐'} ${esc(opt)}`).join('&nbsp;&nbsp;&nbsp;');
  }

  function kvTable(rows) {
    return `<table class="pdf-table">${rows
      .map(([k, v]) => `<tr><th style="width:32%;">${esc(k)}</th><td>${esc(v || '')}</td></tr>`)
      .join('')}</table>`;
  }

  function dataTable(cols, rows) {
    return `<table class="pdf-table">
      <thead><tr>${cols.map((c) => `<th>${esc(c.label.replace(/（可打字或貼圖）/g, ''))}</th>`).join('')}</tr></thead>
      <tbody>${(rows || [])
        .map(
          (r) =>
            `<tr>${cols
              .map((c) => {
                const txt = esc(r[c.key] || '');
                const imgSrc = c.imageKey && r[c.imageKey] ? r[c.imageKey] : '';
                if (imgSrc) {
                  return `<td>${txt ? `<div>${txt}</div>` : ''}<img class="pdf-cell-img" src="${esc(imgSrc)}" width="160" style="max-width:160px;max-height:110px;display:block;margin-top:4px;border:1px solid #9ca3af;" /></td>`;
                }
                return `<td>${txt}</td>`;
              })
              .join('')}</tr>`
        )
        .join('')}</tbody>
    </table>`;
  }

  function buildSsePaperHtml(raw) {
    const d = mergeDeep(createDefaultSse(), raw);
    return `
      <div class="pdf-doc">
        <div class="pdf-header">
          <div class="pdf-org">CRIMINAL INTELLIGENCE UNIT</div>
          <div class="pdf-title">SENSITIVE SITE EXPLOITATION REPORT (SSE)</div>
          <div class="pdf-subtitle">敏感地點情報蒐集報告</div>
          <div class="pdf-class">FOR OFFICIAL USE ONLY — 僅供公務使用</div>
          <div class="pdf-meta">文件代碼：CIU-SSE-SAMPLE ｜ 填報說明：請據實填寫；不適用欄位註明 N/A。</div>
        </div>

        <div class="pdf-sec">
          <h4>I  壹、基本資料 | GENERAL INFORMATION</h4>
          ${kvTable([
            ['報告編號 Report No.', d.general.report_no],
            ['案件編號 Case No.', d.general.case_no],
            ['關聯 AAR 編號 Associated AAR No.', d.general.aar_no],
            ['勤務代號 Operation Name', d.general.op_name],
            ['填報人員 Reporting Officer', d.general.officer],
            ['警務編號 Badge No.', d.general.badge],
            ['情報取得日期 Collection Date', d.general.col_date],
            ['情報取得時間 Collection Time', d.general.col_time],
            ['報告日期 Date of Submission', d.general.submit_date],
            ['直屬主管 Supervising Officer', d.general.supervisor],
          ])}
        </div>

        <div class="pdf-sec">
          <h4>II  貳、敏感地點基本資料 | SITE IDENTIFICATION</h4>
          ${kvTable([
            ['地點代號 Site Designation', d.site.designation],
            ['地點名稱 Site Name', d.site.name],
            ['地理位置 Location', d.site.location],
            ['地點類型 Site Classification', d.site.classification],
            ['已知關聯人員 Associated Individuals', d.site.individuals],
            ['已知關聯組織 Associated Organizations', d.site.orgs],
            ['相關案件 Associated Cases', d.site.cases],
          ])}
          <div class="pdf-box"><strong>地點性質：</strong><br/>${checksLine(SSE_SITE_NATURES, d.site.natures)}</div>
        </div>

        <div class="pdf-sec">
          <h4>III  參、報告目的 | PURPOSE OF REPORT</h4>
          <div class="pdf-box pre-wrap">${esc(d.purpose || 'N/A')}</div>
        </div>

        <div class="pdf-sec">
          <h4>IV  肆、現場觀察紀錄 | SITE OBSERVATIONS</h4>
          ${dataTable(SSE_TABLES.observations.columns, d.observations)}
          <div class="pdf-box"><strong>補充說明：</strong><div class="pre-wrap">${esc(d.obs_notes || '')}</div></div>
        </div>

        <div class="pdf-sec">
          <h4>V  伍、關聯人員及組織紀錄 | ASSOCIATED INDIVIDUALS AND ORGANIZATIONS</h4>
          ${dataTable(SSE_TABLES.linked_entities.columns, d.linked_entities)}
          <div class="pdf-note">尚未確認之人員身分或組織關係，應明確標示為待查證，不得逕行認定為犯罪事實。</div>
        </div>

        <div class="pdf-sec">
          <h4>VI  陸、情報及證物紀錄 | INTELLIGENCE AND EVIDENCE RECORD</h4>
          ${dataTable(SSE_TABLES.intel_records.columns, d.intel_records)}
          <div class="pdf-box"><strong>情報及證物類別：</strong><br/>${checksLine(SSE_EVIDENCE_TYPES, d.evidence_types)}</div>
          <div class="pdf-box"><strong>證物保管及移交紀錄：</strong><div class="pre-wrap">${esc(d.custody_notes || '')}</div></div>
        </div>

        <div class="pdf-sec">
          <h4>VII  柒、情報研判 | INTELLIGENCE ASSESSMENT</h4>
          <div class="pdf-box"><strong>A. 已確認情報 Confirmed Information：</strong><div class="pre-wrap">${esc(d.assessment.confirmed || '')}</div></div>
          <div class="pdf-box"><strong>B. 尚待查證情報 Unverified Information：</strong><div class="pre-wrap">${esc(d.assessment.unverified || '')}</div></div>
          <div class="pdf-box"><strong>C. 綜合研判 Analytical Assessment：</strong><div class="pre-wrap">${esc(d.assessment.analytical || '')}</div></div>
          <div class="pdf-box"><strong>D. 研判可信程度：</strong>${checksLine(SSE_CONFIDENCE_LEVELS, d.assessment.confidence ? [d.assessment.confidence] : [])}<br/><strong>研判理由：</strong><div class="pre-wrap">${esc(d.assessment.confidence_reason || '')}</div></div>
        </div>

        <div class="pdf-sec">
          <h4>VIII  捌、案件關聯性 | CASE RELEVANCE</h4>
          ${dataTable(SSE_TABLES.relevance_rows.columns, d.relevance_rows)}
          <div class="pdf-box">是否涉及其他部門權責： ${d.other_dept !== '是' ? '☑ 否　☐ 是' : '☐ 否　☑ 是'}　相關部門：${esc(d.other_dept_name || 'N/A')}</div>
        </div>

        <div class="pdf-sec">
          <h4>IX  玖、後續處置建議 | RECOMMENDED FOLLOW-UP</h4>
          <div class="pdf-box">${checksLine(SSE_FOLLOWUP_OPTIONS, d.followup_actions)}<br/><strong>建議事項及理由：</strong><div class="pre-wrap">${esc(d.followup_reason || '')}</div></div>
        </div>

        <div class="pdf-sec">
          <h4>X  拾、附件清冊 | ATTACHMENTS</h4>
          ${dataTable(SSE_TABLES.attachments.columns, d.attachments)}
        </div>

        <div class="pdf-sec">
          <h4>XI  拾壹、填報人員聲明 | OFFICER CERTIFICATION</h4>
          <div class="pdf-note">本人確認本報告所載情報及相關紀錄均依實際取得之資料據實填報，並已明確區分客觀事實、未經查證資訊及個人研判，未有故意隱匿、變造或不實登載之情事。</div>
          ${kvTable([
            ['填報人員簽署', d.certification.signer],
            ['警務編號', d.certification.badge],
            ['簽署日期及時間', d.certification.signed_at],
          ])}
        </div>

        <div class="pdf-sec">
          <h4>XII  拾貳、主管審核 | SUPERVISORY REVIEW</h4>
          <div class="pdf-box">${checksLine(SSE_REVIEW_DECISIONS, d.review.decisions)}<br/><strong>主管審核意見：</strong><div class="pre-wrap">${esc(d.review.comments || '')}</div></div>
          ${kvTable([
            ['審核主管簽署', d.review.reviewer],
            ['審核日期及時間', d.review.reviewed_at],
          ])}
        </div>

        <div class="pdf-footer">未經授權，不得閱覽、複製、轉載、散布或揭露本文件內容。</div>
      </div>
    `;
  }

  function buildAarPaperHtml(raw) {
    const d = mergeDeep(createDefaultAar(), raw);
    return `
      <div class="pdf-doc">
        <div class="pdf-header">
          <div class="pdf-org">CRIMINAL INTELLIGENCE UNIT</div>
          <div class="pdf-title">AFTER ACTION REPORT (AAR)</div>
          <div class="pdf-subtitle">勤務行動後報告</div>
          <div class="pdf-class">FOR OFFICIAL USE ONLY — 僅供公務使用</div>
          <div class="pdf-meta">文件代碼：CIU-AAR-SAMPLE ｜ 填報說明：請據實填寫；不適用欄位註明 N/A。</div>
        </div>

        <div class="pdf-sec">
          <h4>I  壹、基本資料 | GENERAL INFORMATION</h4>
          ${kvTable([
            ['報告編號 Report No.', d.general.report_no],
            ['案件編號 Case No.', d.general.case_no],
            ['勤務代號 Operation Name', d.general.op_name],
            ['填報人員 Reporting Officer', d.general.officer],
            ['警務編號 Badge No.', d.general.badge],
            ['勤務日期 Operation Date', d.general.op_date],
            ['勤務開始時間 Start Time', d.general.start_time],
            ['勤務結束時間 End Time', d.general.end_time],
            ['報告日期 Date of Submission', d.general.submit_date],
            ['直屬主管 Supervising Officer', d.general.supervisor],
          ])}
        </div>

        <div class="pdf-sec">
          <h4>II  貳、勤務執行情形 | OPERATION STATUS</h4>
          <div class="pdf-box"><strong>勤務類別：</strong><br/>${checksLine(AAR_OP_TYPES, d.op_types)}</div>
          <div class="pdf-box"><strong>本日勤務涉及事項：</strong><br/>${checksLine(AAR_INVOLVED_ITEMS, d.involved_items)}</div>
        </div>

        <div class="pdf-sec">
          <h4>III  參、勤務摘要 | EXECUTIVE SUMMARY</h4>
          <div class="pdf-box pre-wrap">${esc(d.summary || 'N/A')}</div>
        </div>

        <div class="pdf-sec">
          <h4>IV  肆、勤務事件紀錄 | CHRONOLOGY OF EVENTS</h4>
          ${dataTable(AAR_TABLES.chronology.columns, d.chronology)}
        </div>

        <div class="pdf-sec">
          <h4>V  伍、涉及不法活動紀錄 | INVOLVEMENT IN UNLAWFUL ACTIVITIES</h4>
          ${kvTable([
            ['事件日期及時間', d.unlawful.datetime],
            ['事件地點', d.unlawful.location],
            ['涉及之不法活動', d.unlawful.activity],
            ['涉及人員', d.unlawful.persons],
            ['填報人員之參與情形', d.unlawful.participation],
            ['相關事件經過', d.unlawful.details],
            ['事件最終結果', d.unlawful.outcome],
            ['相關案件編號', d.unlawful.case_no],
          ])}
          <div class="pdf-box"><strong>補充說明：</strong><div class="pre-wrap">${esc(d.unlawful.notes || '')}</div></div>
        </div>

        <div class="pdf-sec">
          <h4>VI  陸、不法所得及證物紀錄 | ILLICIT PROCEEDS AND EVIDENCE</h4>
          ${dataTable(AAR_TABLES.proceeds.columns, d.proceeds)}
          <div class="pdf-box"><strong>物品移交及保管情形：</strong><div class="pre-wrap">${esc(d.proceeds_custody || '')}</div></div>
        </div>

        <div class="pdf-sec">
          <h4>VII  柒、與執法人員接觸紀錄 | LAW ENFORCEMENT CONTACT</h4>
          <div class="pdf-box">${checksLine(AAR_LE_CONTACT_TYPES, d.le_contact.types)}</div>
          ${kvTable([
            ['涉及執法機關', d.le_contact.agency],
            ['涉及執法人員', d.le_contact.officers],
            ['相關案件編號', d.le_contact.case_no],
          ])}
          <div class="pdf-box"><strong>事件經過及處置結果：</strong><div class="pre-wrap">${esc(d.le_contact.details || '')}</div></div>
        </div>

        <div class="pdf-sec">
          <h4>VIII  捌、武力使用及勤務安全事件 | USE OF FORCE AND SAFETY INCIDENTS</h4>
          <div class="pdf-box">
            是否涉及武力使用： ${d.safety.use_of_force !== '是' ? '☑ 否　☐ 是' : '☐ 否　☑ 是'}<br/>
            是否發生人員傷亡： ${d.safety.casualties !== '是' ? '☑ 否　☐ 是' : '☐ 否　☑ 是'}<br/>
            是否發生臥底身分暴露或其他勤務安全疑慮： ${d.safety.compromised !== '是' ? '☑ 否　☐ 是' : '☐ 否　☑ 是'}<br/>
            <strong>相關事件說明：</strong><div class="pre-wrap">${esc(d.safety.details || '')}</div>
          </div>
        </div>

        <div class="pdf-sec">
          <h4>IX  玖、情報取得情形 | INTELLIGENCE OBTAINED</h4>
          <div class="pdf-box pre-wrap">${esc(d.intel_obtained.details || '')}</div>
          <div class="pdf-box">是否另行提交 SSE 報告： ${d.intel_obtained.submit_sse !== '是' ? '☑ 否　☐ 是' : '☐ 否　☑ 是'}　報告編號：${esc(d.intel_obtained.sse_report_no || 'N/A')}</div>
        </div>

        <div class="pdf-sec">
          <h4>X  拾、後續追蹤及建議事項 | FOLLOW-UP AND RECOMMENDATIONS</h4>
          <div class="pdf-box pre-wrap">${esc(d.followup || '')}</div>
        </div>

        <div class="pdf-sec">
          <h4>XI  拾壹、附件清冊 | ATTACHMENTS</h4>
          ${dataTable(AAR_TABLES.attachments.columns, d.attachments)}
        </div>

        <div class="pdf-sec">
          <h4>XII  拾貳、填報人員聲明 | OFFICER CERTIFICATION</h4>
          <div class="pdf-note">本人確認本報告所載事項均依實際勤務情形據實填報，未有故意隱匿、遺漏、變造或不實登載之情事，並願依相關規章接受查核。</div>
          ${kvTable([
            ['填報人員簽署', d.certification.signer],
            ['警務編號', d.certification.badge],
            ['簽署日期及時間', d.certification.signed_at],
          ])}
        </div>

        <div class="pdf-sec">
          <h4>XIII  拾參、主管審核 | SUPERVISORY REVIEW</h4>
          <div class="pdf-box">${checksLine(AAR_REVIEW_DECISIONS, d.review.decisions)}<br/><strong>主管審核意見：</strong><div class="pre-wrap">${esc(d.review.comments || '')}</div></div>
          ${kvTable([
            ['審核主管簽署', d.review.reviewer],
            ['審核日期及時間', d.review.reviewed_at],
          ])}
        </div>

        <div class="pdf-footer">未經授權，不得閱覽、複製、轉載、散布或揭露本文件內容。</div>
      </div>
    `;
  }

  function buildReportOverviewPaperHtml(report, resolvedPhotos = null) {
    const suspectStr = [
      ...(report.suspects || []).map((s) => `${s.name}${s.alias ? ` (${s.alias})` : ''}`),
      ...(report.suspect_names_extra ? [report.suspect_names_extra] : []),
    ].join('、') || '無';
    const photoList = resolvedPhotos || report.photos || [];
    const photosHtml = photoList.length
      ? `<div class="pdf-photos">${photoList
          .map(
            (p) =>
              `<div class="pdf-photo-item"><img src="${esc(p.file_path)}" width="240" style="max-width:240px;max-height:180px;" /><div>${esc(p.caption || '')}</div></div>`
          )
          .join('')}</div>`
      : '';
    return `
      <div class="pdf-doc">
        <div class="pdf-header">
          <div class="pdf-org">CRIMINAL INTELLIGENCE UNIT</div>
          <div class="pdf-title">CIU CASE INVESTIGATION REPORT</div>
          <div class="pdf-subtitle">刑事調查科案件報告 · ${esc(report.case_number)}</div>
          <div class="pdf-class">FOR OFFICIAL USE ONLY — 僅供公務使用</div>
        </div>
        ${kvTable([
          ['案件編號', report.case_number],
          ['案件標題', report.title],
          ['案件狀態', report.status],
          ['機密級別', report.visibility_label || report.visibility_mode],
          ['承辦人員', report.handling_officer],
          ['關聯幫派', report.gang?.name || '無'],
          ['涉案人員', suspectStr],
        ])}
        <div class="pdf-sec"><h4>案件大綱</h4><div class="pdf-box pre-wrap">${esc(report.summary)}</div></div>
        <div class="pdf-sec"><h4>案件過程</h4><div class="pdf-box pre-wrap">${esc(report.process_log)}</div></div>
        ${photosHtml ? `<div class="pdf-sec"><h4>相關照片附件</h4>${photosHtml}</div>` : ''}
      </div>
    `;
  }

  function exportPdf({ title, sseData = null, aarData = null, report = null }) {
    const printRoot = document.getElementById('print-root');
    if (!printRoot) return;
    const chunks = [];
    if (report) chunks.push(buildReportOverviewPaperHtml(report));
    if (sseData) chunks.push(buildSsePaperHtml(sseData));
    if (aarData) chunks.push(buildAarPaperHtml(aarData));

    printRoot.innerHTML = chunks.join('<div class="pdf-page-break"></div>');
    const prevTitle = document.title;
    document.title = title || 'CIU-Report';
    setTimeout(() => {
      window.print();
      document.title = prevTitle;
    }, 120);
  }

  async function exportWord({ title, sseData = null, aarData = null, report = null }) {
    const chunks = [];
    if (report) {
      const resolvedPhotos = await Promise.all(
        (report.photos || []).map(async (p) => ({
          ...p,
          file_path: await urlToDataUrl(p.file_path),
        }))
      );
      chunks.push(buildReportOverviewPaperHtml(report, resolvedPhotos));
    }
    if (sseData) chunks.push(buildSsePaperHtml(sseData));
    if (aarData) chunks.push(buildAarPaperHtml(aarData));

    const bodyHtml = chunks.join('<br clear="all" style="page-break-before:always;" />');
    const wordHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${esc(title || 'CIU-Report')}</title>
  <style>
    @page { size: A4; margin: 1.5cm; }
    body { font-family: "PMingLiU", "Microsoft JhengHei", serif; color: #111827; font-size: 11pt; }
    .pdf-header { text-align: center; border-bottom: 2px solid #111827; padding-bottom: 8px; margin-bottom: 12px; }
    .pdf-org { font-size: 10pt; font-weight: bold; letter-spacing: 2px; color: #374151; }
    .pdf-title { font-size: 14pt; font-weight: bold; }
    .pdf-subtitle { font-size: 13pt; font-weight: bold; }
    .pdf-class { font-size: 9pt; font-weight: bold; color: #991b1b; margin-top: 3px; }
    .pdf-meta { font-size: 9pt; color: #4b5563; margin-top: 3px; }
    .pdf-sec { margin-bottom: 10px; }
    h4 { margin: 8px 0 4px; font-size: 11pt; background: #e5e7eb; padding: 4px 8px; border-left: 4px solid #1e3a8a; }
    .pdf-table { width: 100%; border-collapse: collapse; margin-bottom: 6px; font-size: 10pt; }
    .pdf-table th, .pdf-table td { border: 1px solid #4b5563; padding: 5px 7px; vertical-align: top; }
    .pdf-table th { background: #f3f4f6; font-weight: bold; }
    .pdf-box { border: 1px solid #4b5563; padding: 6px 8px; margin-top: 4px; font-size: 10pt; line-height: 1.5; }
    .pdf-note { font-size: 9pt; color: #4b5563; font-style: italic; margin-top: 4px; }
    .pdf-footer { margin-top: 14px; padding-top: 6px; border-top: 1px solid #9ca3af; text-align: center; font-size: 9pt; color: #6b7280; }
    .pre-wrap { white-space: pre-wrap; }
    .pdf-photo-item { margin-bottom: 8px; }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

    const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'CIU-Report').replace(/[\\/:*?"<>|]/g, '_')}.doc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  window.CIUForms = {
    createDefaultSse,
    createDefaultAar,
    renderSseEditor,
    readSseEditor,
    renderAarEditor,
    readAarEditor,
    buildSsePaperHtml,
    buildAarPaperHtml,
    exportPdf,
    exportWord,
  };
})();
