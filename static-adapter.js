(function () {
  const STORAGE_KEY = 'ciu_mdt_static_db_v2';
  const SESSION_KEY = 'ciu_mdt_static_uid_v2';

  const RANKS = {
    Commander: { key: 'Commander', level: 4, label: 'Commander 部門長', shortLabel: '部門長' },
    Supervisor: { key: 'Supervisor', level: 3, label: 'Supervisor 部門主管', shortLabel: '部門主管' },
    'Deputy Supervisor': {
      key: 'Deputy Supervisor',
      level: 2,
      label: 'Deputy Supervisor 部門副主管',
      shortLabel: '部門副主管',
    },
    Member: { key: 'Member', level: 1, label: 'Member 部門組員', shortLabel: '部門組員' },
  };

  const VISIBILITY_MODES = {
    all: { key: 'all', label: '全員公開（全體組員）', minLevel: 1 },
    deputy_plus: { key: 'deputy_plus', label: '副主管以上限定', minLevel: 2 },
    supervisor_plus: { key: 'supervisor_plus', label: '部門主管以上限定', minLevel: 3 },
    commander: { key: 'commander', label: '僅限部門長 (Commander)', minLevel: 4 },
    specific: { key: 'specific', label: '指定特定人選可見', minLevel: null },
  };

  const PERMISSION_MODULES = {
    reports: { label: '案件報告', actions: ['view', 'create', 'edit', 'delete'] },
    photos: { label: '檢視照片', actions: ['view'] },
    suspects: { label: '涉案人員', actions: ['view', 'create', 'edit', 'delete'] },
    evidence: { label: '證物登記與資料', actions: ['view', 'create', 'edit', 'delete'] },
    gangs: { label: '各幫派資料', actions: ['view', 'create', 'edit', 'delete'] },
    members: { label: '成員權限管理', actions: ['view', 'create', 'edit'] },
  };

  function getYYMMDD() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: '2-digit',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return `${map.year}${map.month}${map.day}`;
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function getRankLevel(rank) {
    return RANKS[rank]?.level || 0;
  }

  function getDefaultMatrixForRank(rank) {
    const level = getRankLevel(rank);
    return {
      reports: { view: level >= 1, create: level >= 1, edit: level >= 2, delete: level >= 2 },
      photos: { view: level >= 1 },
      suspects: { view: level >= 1, create: level >= 1, edit: level >= 1, delete: level >= 2 },
      evidence: { view: level >= 1, create: level >= 1, edit: level >= 2, delete: level >= 2 },
      gangs: { view: level >= 1, create: level >= 2, edit: level >= 2, delete: level >= 2 },
      members: { view: level >= 3, create: level >= 3, edit: level >= 3 },
    };
  }

  function normalizeMatrix(input, fallbackRank = 'Member') {
    const base = getDefaultMatrixForRank(fallbackRank);
    if (!input || typeof input !== 'object') return base;
    const out = {};
    for (const [mod, meta] of Object.entries(PERMISSION_MODULES)) {
      out[mod] = {};
      for (const act of meta.actions) {
        out[mod][act] = input[mod] && typeof input[mod][act] === 'boolean' ? input[mod][act] : Boolean(base[mod]?.[act]);
      }
    }
    return out;
  }

  function resolveUserMatrix(user) {
    if (!user) return getDefaultMatrixForRank('Member');
    if (user.permissions_matrix) return normalizeMatrix(user.permissions_matrix, user.rank);
    return getDefaultMatrixForRank(user.rank);
  }

  function hasPerm(user, mod, act) {
    if (!user || !user.active) return false;
    return Boolean(resolveUserMatrix(user)[mod]?.[act]);
  }

  function createSeedState() {
    const ts = nowISO();
    const yymmdd = getYYMMDD();
    return {
      seq: { users: 4, gangs: 3, suspects: 2, reports: 3, report_photos: 0, evidence: 2, evidence_photos: 0 },
      users: [
        { id: 1, username: 'commander', password: 'ciu1234', full_name: '陳志遠 (Marcus Chen)', badge_number: 'CIU-01', rank: 'Commander', active: true, permissions_matrix: null, created_at: ts, last_login_at: ts },
        { id: 2, username: 'supervisor', password: 'ciu1234', full_name: '林柏宇 (Ethan Lin)', badge_number: 'CIU-02', rank: 'Supervisor', active: true, permissions_matrix: null, created_at: ts, last_login_at: null },
        { id: 3, username: 'deputy', password: 'ciu1234', full_name: '張雅婷 (Claire Chang)', badge_number: 'CIU-03', rank: 'Deputy Supervisor', active: true, permissions_matrix: null, created_at: ts, last_login_at: null },
        { id: 4, username: 'member1', password: 'ciu1234', full_name: '王建宏 (Kevin Wang)', badge_number: 'CIU-11', rank: 'Member', active: true, permissions_matrix: null, created_at: ts, last_login_at: null },
      ],
      gangs: [
        {
          id: 1,
          name: 'Vagos 黃幫',
          short_tag: 'LSV',
          color: '#eab308',
          territory: 'Rancho / 南部工業區 / Jametown St',
          threat_level: '高',
          leaders: 'El Jefe（疑似代號）',
          vehicles_features: '黃色改裝 Sultan RS、低底盤 Buccaneer；成員多著黃色頭巾與工裝外套',
          notes: '長期涉及南部街區非法軍火交易與制式手槍改造，近期於夜間碼頭周邊活動頻繁。',
          photo_path: '',
          parent_gang_id: null,
          created_by: 3,
          created_at: ts,
          updated_at: ts,
        },
        {
          id: 2,
          name: 'Ballas 紫幫',
          short_tag: 'BGS',
          color: '#a855f7',
          territory: 'Grove Street / Davis / Chamberlain Hills',
          threat_level: '極高',
          leaders: 'K.T.（疑似主導南部毒品線）',
          vehicles_features: '紫色雙門跑車、霧面紫 Kuruma；著紫色連帽衫與球衣',
          notes: '高度組織化街頭幫派，涉及多起搶劫運鈔車與高純度違禁品分銷。',
          photo_path: '',
          parent_gang_id: null,
          created_by: 2,
          created_at: ts,
          updated_at: ts,
        },
        {
          id: 3,
          name: 'Vagos 碼頭分支',
          short_tag: 'LSV-DOCK',
          color: '#facc15',
          territory: '洛聖都南部貨櫃碼頭 / Cypress Flats',
          threat_level: '中',
          leaders: 'Chico（碼頭接頭人）',
          vehicles_features: '黃色貨卡 Bobcat XL、改裝機車',
          notes: '隸屬 Vagos 黃幫之港口走私與軍火接應分支。',
          photo_path: '',
          parent_gang_id: 1,
          created_by: 3,
          created_at: ts,
          updated_at: ts,
        },
      ],
      gang_relations: [
        { gang_id: 1, target_gang_id: 2, relation_type: '仇恨' },
        { gang_id: 2, target_gang_id: 1, relation_type: '仇恨' },
      ],
      suspects: [
        {
          id: 1,
          name: 'Carlos Vega',
          alias: 'C-Dog',
          cid: 'LS-884210',
          fingerprint: 'FP84A92C',
          phone: 'BBCall 094-8821',
          gang_id: 1,
          status: '通緝中',
          photo_path: '',
          notes: '左頸有蛇形刺青，涉嫌主導南部工業區無照槍枝流向。',
          created_by: 4,
          created_at: ts,
          updated_at: ts,
        },
        {
          id: 2,
          name: 'Devon Brooks',
          alias: 'DB',
          cid: 'LS-903112',
          fingerprint: 'FP31K709',
          phone: '大哥大 090-555-0193',
          gang_id: 2,
          status: '觀察中',
          photo_path: '',
          notes: '多次出現於 Davis 洗車場後方交易點，駕駛無牌紫色 Sultan。',
          created_by: 3,
          created_at: ts,
          updated_at: ts,
        },
      ],
      reports: [
        {
          id: 1,
          case_number: `CASE-${yymmdd}-001`,
          title: '南部工業區非法槍械交易埋伏案',
          handling_officer: '王建宏 (CIU-11)、張雅婷 (CIU-03)',
          suspect_names_extra: '',
          gang_id: 1,
          summary: '線報指出 Vagos 相關成員於 Rancho 倉庫區進行制式手槍交貨，CIU 小組進行外圍監控與攔查。',
          process_log: '01:20 便衣小組就位監控倉庫出口。\n01:45 目標車輛出現，疑似進行箱型貨物交接。\n02:05 嫌犯 Carlos Vega 察覺異常棄車逃逸，現場查扣無序號手槍 2 把與現金。',
          status: '調查中',
          visibility_mode: 'all',
          suspect_ids: [1],
          allowed_user_ids: [],
          created_by: 4,
          updated_by: 4,
          created_at: ts,
          updated_at: ts,
        },
        {
          id: 2,
          case_number: `CASE-${yymmdd}-002`,
          title: 'Davis 線人身分保護與毒品資金鏈專案',
          handling_officer: '張雅婷 (CIU-03)、林柏宇 (CIU-02)',
          suspect_names_extra: '待查不明中間人 1 名',
          gang_id: 2,
          summary: '針對 Ballas 高層資金洗錢線進行臥底追蹤，目前線人仍在社區內活動，案件列為副主管以上機密。',
          process_log: '已取得線人初步通聯紀錄與洗車場金流截圖，待核對銀行帳號後申請搜索票。',
          status: '待辦',
          visibility_mode: 'deputy_plus',
          suspect_ids: [2],
          allowed_user_ids: [],
          created_by: 3,
          updated_by: 3,
          created_at: ts,
          updated_at: ts,
        },
        {
          id: 3,
          case_number: `CASE-${yymmdd}-003`,
          title: '警局內部情資外洩疑慮專案（指定調查小組）',
          handling_officer: '陳志遠 (CIU-01)',
          suspect_names_extra: '',
          gang_id: null,
          summary: '針對近期兩次掃蕩行動走漏風聲進行內部通訊比對，僅限指定偵辦人員閱覽。',
          process_log: '已調閱執勤無線電頻道進出紀錄，目前鎖定特定時段發話紀錄比對中。',
          status: '調查中',
          visibility_mode: 'specific',
          suspect_ids: [],
          allowed_user_ids: [2],
          created_by: 1,
          updated_by: 1,
          created_at: ts,
          updated_at: ts,
        },
      ],
      report_photos: [],
      evidence: [
        {
          id: 1,
          evidence_number: `CIU-${yymmdd}-001`,
          report_id: 1,
          suspect_id: 1,
          seized_from_name: 'Carlos Vega',
          category: '槍械武器',
          item_name: 'Combat Pistol 改裝手槍（磨除序號）',
          quantity: '2',
          serial_number: 'SCRATCHED-994X',
          description: '槍身序號遭砂輪磨除，附帶 9mm 彈匣 2 個。',
          seized_location: 'Rancho 南部工業區 4 號倉庫',
          storage_location: 'CIU 證物室 A-02 槍械櫃',
          status: '扣押保管中',
          registered_by: 4,
          registered_by_name: '王建宏 (CIU-11)',
          created_at: ts,
          updated_at: ts,
        },
        {
          id: 2,
          evidence_number: `CIU-${yymmdd}-002`,
          report_id: 1,
          suspect_id: 1,
          seized_from_name: 'Carlos Vega',
          category: '電子設備',
          item_name: '類比大哥大黑金剛 & BBCall 呼叫器',
          quantity: '1',
          serial_number: 'FCC-86MOTO-3590',
          description: '遺留於逃逸車輛副駕駛座，待電信科調閱近期呼叫器留言與通聯紀錄。',
          seized_location: 'Rancho 南部工業區 4 號倉庫外',
          storage_location: 'CIU 證物室電信櫃 E-05',
          status: '送驗鑑識中',
          registered_by: 3,
          registered_by_name: '張雅婷 (CIU-03)',
          created_at: ts,
          updated_at: ts,
        },
      ],
      evidence_photos: [],
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.gang_relations)) parsed.gang_relations = [];
        return parsed;
      }
    } catch {
      // ignore
    }
    const seed = createSeedState();
    saveDB(seed);
    return seed;
  }

  function saveDB(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function jsonRes(status, data) {
    return new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  function errRes(status, message) {
    return jsonRes(status, { error: message });
  }

  function buildPermissions(user) {
    const level = getRankLevel(user.rank);
    const matrix = resolveUserMatrix(user);
    return {
      rank_level: level,
      rank_label: RANKS[user.rank]?.label || user.rank,
      rank_short: RANKS[user.rank]?.shortLabel || user.rank,
      matrix,
      can_view_reports: matrix.reports.view,
      can_create_report: matrix.reports.create,
      can_edit_all_reports: matrix.reports.edit,
      can_delete_reports: matrix.reports.delete,
      can_view_photos: matrix.photos.view,
      can_view_suspects: matrix.suspects.view,
      can_create_suspects: matrix.suspects.create,
      can_edit_suspects: matrix.suspects.edit,
      can_delete_suspects: matrix.suspects.delete,
      can_view_evidence: matrix.evidence.view,
      can_create_evidence: matrix.evidence.create,
      can_edit_evidence: matrix.evidence.edit,
      can_delete_evidence: matrix.evidence.delete,
      can_view_gangs: matrix.gangs.view,
      can_create_gangs: matrix.gangs.create,
      can_edit_gangs: matrix.gangs.edit,
      can_delete_gangs: matrix.gangs.delete,
      can_manage_gangs: matrix.gangs.create || matrix.gangs.edit || matrix.gangs.delete,
      can_manage_members: matrix.members.view || matrix.members.create || matrix.members.edit,
      can_create_members: matrix.members.create,
      can_edit_members: matrix.members.edit,
    };
  }

  function sanitizeUser(u) {
    return {
      id: u.id,
      username: u.username,
      full_name: u.full_name,
      badge_number: u.badge_number,
      rank: u.rank,
      active: Boolean(u.active),
      created_at: u.created_at,
      last_login_at: u.last_login_at,
      permissions: buildPermissions(u),
    };
  }

  function canViewReport(user, report) {
    if (!hasPerm(user, 'reports', 'view') || !report) return false;
    if (report.created_by === user.id) return true;
    const level = getRankLevel(user.rank);
    const mode = report.visibility_mode || 'all';
    if (mode === 'all') return level >= 1;
    if (mode === 'deputy_plus') return level >= 2;
    if (mode === 'supervisor_plus') return level >= 3;
    if (mode === 'commander') return level >= 4;
    if (mode === 'specific') return Array.isArray(report.allowed_user_ids) && report.allowed_user_ids.includes(user.id);
    return false;
  }

  function canEditReport(user, report) {
    return canViewReport(user, report) && hasPerm(user, 'reports', 'edit');
  }

  function canDeleteReport(user, report) {
    return canViewReport(user, report) && hasPerm(user, 'reports', 'delete');
  }

  function enrichReport(db, r, viewer) {
    if (viewer && !canViewReport(viewer, r)) return null;
    const gang = r.gang_id ? db.gangs.find((g) => g.id === r.gang_id) || null : null;
    const creatorRow = db.users.find((u) => u.id === r.created_by);
    const creator = creatorRow
      ? { id: creatorRow.id, full_name: creatorRow.full_name, badge_number: creatorRow.badge_number, rank: creatorRow.rank }
      : null;
    const suspects = (r.suspect_ids || [])
      .map((sid) => db.suspects.find((s) => s.id === sid))
      .filter(Boolean)
      .map((s) => {
        const g = s.gang_id ? db.gangs.find((x) => x.id === s.gang_id) : null;
        return { ...s, gang_name: g?.name || '', gang_color: g?.color || '' };
      });
    const allowed_users = (r.allowed_user_ids || [])
      .map((uid) => db.users.find((u) => u.id === uid))
      .filter(Boolean)
      .map((u) => ({ id: u.id, full_name: u.full_name, badge_number: u.badge_number, rank: u.rank }));
    const photos = db.report_photos.filter((p) => p.report_id === r.id);
    const evidence = db.evidence.filter((e) => e.report_id === r.id);
    return {
      ...r,
      gang,
      creator,
      suspects,
      allowed_users,
      photos,
      evidence,
      visibility_label: VISIBILITY_MODES[r.visibility_mode]?.label || r.visibility_mode,
      can_edit: viewer ? canEditReport(viewer, r) : false,
      can_delete: viewer ? canDeleteReport(viewer, r) : false,
    };
  }

  function isGangAncestor(db, candidateAncestorId, startGangId) {
    let cur = startGangId;
    const seen = new Set();
    while (cur && !seen.has(cur)) {
      if (cur === candidateAncestorId) return true;
      seen.add(cur);
      const row = db.gangs.find((x) => x.id === cur);
      cur = row ? row.parent_gang_id : null;
    }
    return false;
  }

  function enrichGang(db, row, viewer) {
    const parentRow = row.parent_gang_id ? db.gangs.find((x) => x.id === row.parent_gang_id) : null;
    const parent_gang = parentRow
      ? { id: parentRow.id, name: parentRow.name, short_tag: parentRow.short_tag, color: parentRow.color, threat_level: parentRow.threat_level }
      : null;
    const child_gangs = db.gangs
      .filter((x) => x.parent_gang_id === row.id)
      .map((x) => ({ id: x.id, name: x.name, short_tag: x.short_tag, color: x.color, threat_level: x.threat_level }));
    const rels = db.gang_relations.filter((r) => r.gang_id === row.id);
    const friendly_gangs = rels
      .filter((r) => r.relation_type === '友好')
      .map((r) => db.gangs.find((x) => x.id === r.target_gang_id))
      .filter(Boolean)
      .map((x) => ({ id: x.id, name: x.name, short_tag: x.short_tag, color: x.color, threat_level: x.threat_level }));
    const hostile_gangs = rels
      .filter((r) => r.relation_type === '仇恨')
      .map((r) => db.gangs.find((x) => x.id === r.target_gang_id))
      .filter(Boolean)
      .map((x) => ({ id: x.id, name: x.name, short_tag: x.short_tag, color: x.color, threat_level: x.threat_level }));
    return {
      ...row,
      parent_gang,
      child_gangs,
      child_gang_ids: child_gangs.map((c) => c.id),
      friendly_gangs,
      friendly_gang_ids: friendly_gangs.map((f) => f.id),
      hostile_gangs,
      hostile_gang_ids: hostile_gangs.map((h) => h.id),
      suspect_count: db.suspects.filter((s) => s.gang_id === row.id).length,
      report_count: db.reports.filter((r) => r.gang_id === row.id && canViewReport(viewer, r)).length,
    };
  }

  function syncGangLinks(db, gangId, body) {
    const g = db.gangs.find((x) => x.id === gangId);
    if (!g) return;
    if (body.parent_gang_id !== undefined) {
      const pid = body.parent_gang_id ? Number(body.parent_gang_id) : null;
      if (pid === gangId) throw new Error('幫派無法將自己設為上級幫派。');
      if (pid && isGangAncestor(db, gangId, pid)) {
        throw new Error('層級設定循環錯誤：所選上級幫派目前為此幫派的分支。');
      }
      g.parent_gang_id = pid;
    }
    if (Array.isArray(body.child_gang_ids)) {
      const childIds = [...new Set(body.child_gang_ids.map(Number).filter((n) => n > 0))];
      for (const cid of childIds) {
        if (cid === gangId) throw new Error('幫派無法將自己設為下方分支。');
        if (g.parent_gang_id && cid === g.parent_gang_id) throw new Error('上級幫派與下方分支不可為同一個幫派。');
        if (g.parent_gang_id && isGangAncestor(db, cid, g.parent_gang_id)) {
          throw new Error('層級設定循環錯誤：所選分支幫派為目前上級幫派的祖先。');
        }
      }
      for (const other of db.gangs) {
        if (other.parent_gang_id === gangId && !childIds.includes(other.id)) other.parent_gang_id = null;
        if (childIds.includes(other.id)) other.parent_gang_id = gangId;
      }
    }
    if (Array.isArray(body.friendly_gang_ids) || Array.isArray(body.hostile_gang_ids)) {
      const friendlyIds = Array.isArray(body.friendly_gang_ids)
        ? [...new Set(body.friendly_gang_ids.map(Number).filter((n) => n > 0 && n !== gangId))]
        : db.gang_relations.filter((r) => r.gang_id === gangId && r.relation_type === '友好').map((r) => r.target_gang_id);
      const hostileIds = Array.isArray(body.hostile_gang_ids)
        ? [...new Set(body.hostile_gang_ids.map(Number).filter((n) => n > 0 && n !== gangId))]
        : db.gang_relations.filter((r) => r.gang_id === gangId && r.relation_type === '仇恨').map((r) => r.target_gang_id);
      if (friendlyIds.some((id) => hostileIds.includes(id))) {
        throw new Error('同一幫派不可同時設為「友好」與「仇恨」。');
      }
      db.gang_relations = db.gang_relations.filter((r) => r.gang_id !== gangId && r.target_gang_id !== gangId);
      for (const fid of friendlyIds) {
        db.gang_relations.push({ gang_id: gangId, target_gang_id: fid, relation_type: '友好' });
        db.gang_relations.push({ gang_id: fid, target_gang_id: gangId, relation_type: '友好' });
      }
      for (const hid of hostileIds) {
        db.gang_relations.push({ gang_id: gangId, target_gang_id: hid, relation_type: '仇恨' });
        db.gang_relations.push({ gang_id: hid, target_gang_id: gangId, relation_type: '仇恨' });
      }
    }
  }

  function nextNumber(items, field, prefixBase) {
    const prefix = `${prefixBase}-${getYYMMDD()}-`;
    let maxSeq = 0;
    for (const it of items) {
      const val = it[field] || '';
      if (val.startsWith(prefix)) {
        const n = Number.parseInt(val.slice(prefix.length), 10);
        if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
      }
    }
    return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
  }

  async function handleStaticApi(urlStr, options = {}) {
    const parsed = new URL(urlStr, 'http://static.local');
    const pathname = parsed.pathname;
    const query = parsed.searchParams;
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body ? JSON.parse(options.body) : {};
    const db = loadDB();

    if (method === 'POST' && pathname === '/api/auth/login') {
      const user = db.users.find((u) => u.username === String(body.username || '').trim());
      if (!user || user.password !== String(body.password || '')) return errRes(401, '帳號或密碼錯誤。');
      if (!user.active) return errRes(403, '此警員帳號已停用。');
      user.last_login_at = nowISO();
      saveDB(db);
      localStorage.setItem(SESSION_KEY, String(user.id));
      return jsonRes(200, { user: sanitizeUser(user), token: 'static-session' });
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      localStorage.removeItem(SESSION_KEY);
      return jsonRes(200, { ok: true });
    }

    const uid = Number.parseInt(localStorage.getItem(SESSION_KEY) || '', 10);
    const currentUser = db.users.find((u) => u.id === uid && u.active);
    if (!currentUser) return errRes(401, '尚未登入或登入已逾時，請重新登入。');

    if (method === 'GET' && pathname === '/api/auth/me') {
      return jsonRes(200, { user: sanitizeUser(currentUser), ranks: RANKS, visibility_modes: VISIBILITY_MODES, permission_modules: PERMISSION_MODULES });
    }

    if (method === 'POST' && pathname === '/api/auth/change-password') {
      if (body.old_password !== currentUser.password) return errRes(400, '原密碼不正確。');
      if (String(body.new_password || '').length < 4) return errRes(400, '新密碼長度至少需 4 個字元。');
      currentUser.password = String(body.new_password);
      saveDB(db);
      return jsonRes(200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/officers/directory') {
      const officers = db.users
        .filter((u) => u.active)
        .map((u) => ({ id: u.id, full_name: u.full_name, badge_number: u.badge_number, rank: u.rank }))
        .sort((a, b) => getRankLevel(b.rank) - getRankLevel(a.rank) || a.id - b.id);
      return jsonRes(200, { officers });
    }

    // Members
    if (pathname === '/api/members' && method === 'GET') {
      if (!hasPerm(currentUser, 'members', 'view')) return errRes(403, '權限不足。');
      const members = [...db.users].sort((a, b) => getRankLevel(b.rank) - getRankLevel(a.rank) || a.id - b.id).map(sanitizeUser);
      return jsonRes(200, { members });
    }

    if (pathname === '/api/members' && method === 'POST') {
      if (!hasPerm(currentUser, 'members', 'create')) return errRes(403, '權限不足。');
      const rank = String(body.rank || 'Member');
      if (rank === 'Commander' && getRankLevel(currentUser.rank) < 4) return errRes(403, '僅限部門長可指派 Commander 職階。');
      if (db.users.some((u) => u.username === body.username)) return errRes(409, '此登入帳號已存在。');
      const newUser = {
        id: ++db.seq.users,
        username: String(body.username).trim(),
        password: String(body.password),
        full_name: String(body.full_name).trim(),
        badge_number: String(body.badge_number).trim(),
        rank,
        active: true,
        permissions_matrix: body.permissions_matrix ? normalizeMatrix(body.permissions_matrix, rank) : null,
        created_at: nowISO(),
        last_login_at: null,
      };
      db.users.push(newUser);
      saveDB(db);
      return jsonRes(201, { member: sanitizeUser(newUser) });
    }

    const memberMatch = pathname.match(/^\/api\/members\/(\d+)$/);
    if (memberMatch && method === 'PATCH') {
      if (!hasPerm(currentUser, 'members', 'edit')) return errRes(403, '權限不足。');
      const target = db.users.find((u) => u.id === Number(memberMatch[1]));
      if (!target) return errRes(404, '找不到該成員帳號。');
      if (target.rank === 'Commander' && getRankLevel(currentUser.rank) < 4) return errRes(403, '主管無法修改部門長帳號。');
      if (body.rank === 'Commander' && getRankLevel(currentUser.rank) < 4) return errRes(403, '僅限部門長可指派 Commander 職階。');
      if (body.full_name !== undefined) target.full_name = String(body.full_name).trim();
      if (body.badge_number !== undefined) target.badge_number = String(body.badge_number).trim();
      if (body.rank !== undefined) target.rank = String(body.rank);
      if (body.active !== undefined) target.active = Boolean(body.active);
      if (body.reset_password) target.password = String(body.reset_password);
      if (body.permissions_matrix !== undefined) {
        const normalized = normalizeMatrix(body.permissions_matrix, target.rank);
        if (target.id === currentUser.id && !normalized.members.view) {
          normalized.members.view = true;
          normalized.members.edit = true;
        }
        target.permissions_matrix = normalized;
      }
      saveDB(db);
      return jsonRes(200, { member: sanitizeUser(target) });
    }

    // Reports
    if (pathname === '/api/reports/next-number' && method === 'GET') {
      return jsonRes(200, { case_number: nextNumber(db.reports, 'case_number', 'CASE') });
    }

    if (pathname === '/api/reports' && method === 'GET') {
      if (!hasPerm(currentUser, 'reports', 'view')) return errRes(403, '權限不足。');
      const status = query.get('status') || '';
      const q = (query.get('q') || '').trim().toLowerCase();
      const reports = [...db.reports]
        .reverse()
        .map((r) => enrichReport(db, r, currentUser))
        .filter(Boolean)
        .filter((r) => !status || r.status === status)
        .filter((r) => {
          if (!q) return true;
          return [r.case_number, r.title, r.handling_officer, r.summary, r.process_log, r.suspect_names_extra, r.gang?.name || '', ...r.suspects.map((s) => `${s.name} ${s.alias} ${s.cid}`)]
            .join(' ')
            .toLowerCase()
            .includes(q);
        });
      return jsonRes(200, { reports });
    }

    if (pathname === '/api/reports' && method === 'POST') {
      if (!hasPerm(currentUser, 'reports', 'create')) return errRes(403, '權限不足。');
      const case_number = String(body.case_number || '').trim() || nextNumber(db.reports, 'case_number', 'CASE');
      if (db.reports.some((r) => r.case_number === case_number)) return errRes(409, `案件編號 ${case_number} 已存在。`);
      const ts = nowISO();
      const id = ++db.seq.reports;
      const summary = String(body.summary || '').trim();
      if (body.sse_data && body.aar_data) return errRes(400, 'SSE 與 AAR 報告不可同時選取。');
      const report = {
        id,
        case_number,
        title: String(body.title || '').trim() || (summary.length > 40 ? `${summary.slice(0, 40)}...` : summary),
        handling_officer: String(body.handling_officer || '').trim(),
        suspect_names_extra: String(body.suspect_names_extra || '').trim(),
        gang_id: body.gang_id ? Number(body.gang_id) : null,
        summary,
        process_log: String(body.process_log || '').trim(),
        status: String(body.status || '調查中'),
        visibility_mode: String(body.visibility_mode || 'all'),
        sse_data: body.sse_data && typeof body.sse_data === 'object' ? body.sse_data : null,
        aar_data: body.aar_data && typeof body.aar_data === 'object' ? body.aar_data : null,
        suspect_ids: Array.isArray(body.suspect_ids) ? body.suspect_ids.map(Number) : [],
        allowed_user_ids: body.visibility_mode === 'specific' && Array.isArray(body.allowed_user_ids) ? body.allowed_user_ids.map(Number) : [],
        created_by: currentUser.id,
        updated_by: currentUser.id,
        created_at: ts,
        updated_at: ts,
      };
      db.reports.push(report);
      for (const p of body.photos || []) {
        if (p?.dataUrl) {
          db.report_photos.push({ id: ++db.seq.report_photos, report_id: id, file_path: p.dataUrl, caption: String(p.caption || '').trim(), uploaded_by: currentUser.id, created_at: ts });
        }
      }
      saveDB(db);
      return jsonRes(201, { report: enrichReport(db, report, currentUser) });
    }

    const repMatch = pathname.match(/^\/api\/reports\/(\d+)$/);
    if (repMatch) {
      const report = db.reports.find((r) => r.id === Number(repMatch[1]));
      if (!report) return errRes(404, '找不到該案件報告。');
      if (method === 'GET') {
        if (!canViewReport(currentUser, report)) return errRes(403, '權限不足。');
        return jsonRes(200, { report: enrichReport(db, report, currentUser) });
      }
      if (method === 'PUT') {
        if (!canEditReport(currentUser, report)) return errRes(403, '權限不足：沒有修改報告權限。');
        const ts = nowISO();
        const summary = String(body.summary ?? report.summary).trim();
        report.case_number = String(body.case_number ?? report.case_number).trim();
        report.title = String(body.title ?? '').trim() || (summary.length > 40 ? `${summary.slice(0, 40)}...` : summary);
        report.handling_officer = String(body.handling_officer ?? report.handling_officer).trim();
        report.suspect_names_extra = String(body.suspect_names_extra ?? report.suspect_names_extra).trim();
        report.gang_id = body.gang_id !== undefined ? (body.gang_id ? Number(body.gang_id) : null) : report.gang_id;
        report.summary = summary;
        report.process_log = String(body.process_log ?? report.process_log).trim();
        report.status = String(body.status ?? report.status);
        report.visibility_mode = String(body.visibility_mode ?? report.visibility_mode);
        if (body.sse_data !== undefined) report.sse_data = body.sse_data && typeof body.sse_data === 'object' ? body.sse_data : null;
        if (body.aar_data !== undefined) report.aar_data = body.aar_data && typeof body.aar_data === 'object' ? body.aar_data : null;
        if (report.sse_data && report.aar_data) return errRes(400, 'SSE 與 AAR 報告不可同時選取。');
        if (Array.isArray(body.suspect_ids)) report.suspect_ids = body.suspect_ids.map(Number);
        report.allowed_user_ids = report.visibility_mode === 'specific' && Array.isArray(body.allowed_user_ids) ? body.allowed_user_ids.map(Number) : [];
        report.updated_by = currentUser.id;
        report.updated_at = ts;
        if (Array.isArray(body.remove_photo_ids)) {
          const rm = new Set(body.remove_photo_ids.map(Number));
          db.report_photos = db.report_photos.filter((p) => !(p.report_id === report.id && rm.has(p.id)));
        }
        for (const p of body.new_photos || []) {
          if (p?.dataUrl) {
            db.report_photos.push({ id: ++db.seq.report_photos, report_id: report.id, file_path: p.dataUrl, caption: String(p.caption || '').trim(), uploaded_by: currentUser.id, created_at: ts });
          }
        }
        saveDB(db);
        return jsonRes(200, { report: enrichReport(db, report, currentUser) });
      }
      if (method === 'DELETE') {
        if (!canDeleteReport(currentUser, report)) return errRes(403, '權限不足：沒有刪除報告權限。');
        db.reports = db.reports.filter((r) => r.id !== report.id);
        db.report_photos = db.report_photos.filter((p) => p.report_id !== report.id);
        saveDB(db);
        return jsonRes(200, { ok: true });
      }
    }

    // Photos
    if (pathname === '/api/photos' && method === 'GET') {
      if (!hasPerm(currentUser, 'photos', 'view')) return errRes(403, '權限不足。');
      const source = query.get('source') || '';
      const q = (query.get('q') || '').trim().toLowerCase();
      const photos = [];
      if (!source || source === 'report') {
        for (const p of [...db.report_photos].reverse()) {
          const r = db.reports.find((x) => x.id === p.report_id);
          if (!r || !canViewReport(currentUser, r)) continue;
          const item = { uid: `report-${p.id}`, source: 'report', file_path: p.file_path, caption: p.caption || r.title, ref_id: r.id, ref_code: r.case_number, ref_title: r.title, created_at: p.created_at };
          if (!q || `${item.ref_code} ${item.ref_title} ${item.caption}`.toLowerCase().includes(q)) photos.push(item);
        }
      }
      if (!source || source === 'evidence') {
        for (const p of [...db.evidence_photos].reverse()) {
          const ev = db.evidence.find((x) => x.id === p.evidence_id);
          if (!ev) continue;
          const r = ev.report_id ? db.reports.find((x) => x.id === ev.report_id) : null;
          if (r && !canViewReport(currentUser, r)) continue;
          const item = { uid: `evidence-${p.id}`, source: 'evidence', file_path: p.file_path, caption: p.caption || ev.item_name, ref_id: ev.id, ref_code: ev.evidence_number, ref_title: ev.item_name, case_number: r?.case_number || null, created_at: p.created_at };
          if (!q || `${item.ref_code} ${item.ref_title} ${item.caption}`.toLowerCase().includes(q)) photos.push(item);
        }
      }
      photos.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return jsonRes(200, { photos });
    }

    // Suspects
    if (pathname === '/api/suspects' && method === 'GET') {
      if (!hasPerm(currentUser, 'suspects', 'view')) return errRes(403, '權限不足。');
      const q = (query.get('q') || '').trim().toLowerCase();
      const suspects = [...db.suspects]
        .reverse()
        .map((s) => {
          const g = s.gang_id ? db.gangs.find((x) => x.id === s.gang_id) : null;
          const repCnt = db.reports.filter((r) => (r.suspect_ids || []).includes(s.id) && canViewReport(currentUser, r)).length;
          const evCnt = db.evidence.filter((e) => e.suspect_id === s.id).length;
          return { ...s, gang_name: g?.name || '', gang_color: g?.color || '', report_count: repCnt, evidence_count: evCnt };
        })
        .filter((s) => !q || `${s.name} ${s.alias} ${s.cid} ${s.fingerprint || ''} ${s.phone || ''} ${s.gang_name} ${s.status} ${s.notes}`.toLowerCase().includes(q));
      return jsonRes(200, { suspects });
    }

    if (pathname === '/api/suspects' && method === 'POST') {
      if (!hasPerm(currentUser, 'suspects', 'create')) return errRes(403, '權限不足。');
      const ts = nowISO();
      const s = {
        id: ++db.seq.suspects,
        name: String(body.name || '').trim(),
        alias: String(body.alias || '').trim(),
        cid: String(body.cid || '').trim(),
        fingerprint: String(body.fingerprint || '').trim(),
        phone: String(body.phone || '').trim(),
        gang_id: body.gang_id ? Number(body.gang_id) : null,
        status: String(body.status || '觀察中').trim(),
        photo_path: body.photo_data || '',
        notes: String(body.notes || '').trim(),
        created_by: currentUser.id,
        created_at: ts,
        updated_at: ts,
      };
      db.suspects.push(s);
      saveDB(db);
      return jsonRes(201, { suspect: s });
    }

    const suspMatch = pathname.match(/^\/api\/suspects\/(\d+)$/);
    if (suspMatch) {
      const s = db.suspects.find((x) => x.id === Number(suspMatch[1]));
      if (!s) return errRes(404, '找不到該涉案人員資料。');
      if (method === 'GET') {
        if (!hasPerm(currentUser, 'suspects', 'view')) return errRes(403, '權限不足。');
        const g = s.gang_id ? db.gangs.find((x) => x.id === s.gang_id) : null;
        const reports = db.reports.filter((r) => (r.suspect_ids || []).includes(s.id)).map((r) => enrichReport(db, r, currentUser)).filter(Boolean);
        const evidence = db.evidence.filter((e) => e.suspect_id === s.id);
        return jsonRes(200, { suspect: { ...s, gang_name: g?.name || '', gang_color: g?.color || '' }, reports, evidence });
      }
      if (method === 'PUT') {
        if (!hasPerm(currentUser, 'suspects', 'edit')) return errRes(403, '權限不足。');
        s.name = String(body.name ?? s.name).trim();
        s.alias = String(body.alias ?? s.alias).trim();
        s.cid = String(body.cid ?? s.cid).trim();
        s.fingerprint = String(body.fingerprint ?? s.fingerprint ?? '').trim();
        s.phone = String(body.phone ?? s.phone).trim();
        s.gang_id = body.gang_id !== undefined ? (body.gang_id ? Number(body.gang_id) : null) : s.gang_id;
        s.status = String(body.status ?? s.status).trim();
        if (body.photo_data) s.photo_path = body.photo_data;
        s.notes = String(body.notes ?? s.notes).trim();
        s.updated_at = nowISO();
        saveDB(db);
        return jsonRes(200, { suspect: s });
      }
      if (method === 'DELETE') {
        if (!hasPerm(currentUser, 'suspects', 'delete')) return errRes(403, '權限不足。');
        db.suspects = db.suspects.filter((x) => x.id !== s.id);
        saveDB(db);
        return jsonRes(200, { ok: true });
      }
    }

    // Evidence
    if (pathname === '/api/evidence/next-number' && method === 'GET') {
      return jsonRes(200, { evidence_number: nextNumber(db.evidence, 'evidence_number', 'CIU') });
    }

    if (pathname === '/api/evidence' && method === 'GET') {
      if (!hasPerm(currentUser, 'evidence', 'view')) return errRes(403, '權限不足。');
      const q = (query.get('q') || '').trim().toLowerCase();
      const cat = query.get('category') || '';
      const st = query.get('status') || '';
      const evidence = [...db.evidence]
        .reverse()
        .filter((e) => (!cat || e.category === cat) && (!st || e.status === st))
        .map((e) => {
          const r = e.report_id ? db.reports.find((x) => x.id === e.report_id) : null;
          const s = e.suspect_id ? db.suspects.find((x) => x.id === e.suspect_id) : null;
          const canSee = !r || canViewReport(currentUser, r);
          return {
            ...e,
            case_number: canSee ? (r?.case_number || null) : '（機密案件）',
            suspect_name: s?.name || '',
            photos: db.evidence_photos.filter((p) => p.evidence_id === e.id),
            can_edit: hasPerm(currentUser, 'evidence', 'edit'),
            can_delete: hasPerm(currentUser, 'evidence', 'delete'),
          };
        })
        .filter((e) => !q || `${e.evidence_number} ${e.item_name} ${e.serial_number} ${e.category} ${e.seized_from_name} ${e.suspect_name} ${e.case_number || ''}`.toLowerCase().includes(q));
      return jsonRes(200, { evidence });
    }

    if (pathname === '/api/evidence' && method === 'POST') {
      if (!hasPerm(currentUser, 'evidence', 'create')) return errRes(403, '權限不足。');
      const evidence_number = String(body.evidence_number || '').trim() || nextNumber(db.evidence, 'evidence_number', 'CIU');
      if (db.evidence.some((e) => e.evidence_number === evidence_number)) return errRes(409, `證物編號 ${evidence_number} 已存在。`);
      const ts = nowISO();
      const id = ++db.seq.evidence;
      const ev = {
        id,
        evidence_number,
        report_id: body.report_id ? Number(body.report_id) : null,
        suspect_id: body.suspect_id ? Number(body.suspect_id) : null,
        seized_from_name: String(body.seized_from_name || '').trim(),
        category: String(body.category || '其他').trim(),
        item_name: String(body.item_name || '').trim(),
        quantity: String(body.quantity || '1').trim(),
        serial_number: String(body.serial_number || '').trim(),
        description: String(body.description || '').trim(),
        seized_location: String(body.seized_location || '').trim(),
        storage_location: String(body.storage_location || '').trim(),
        status: String(body.status || '扣押保管中').trim(),
        registered_by: currentUser.id,
        registered_by_name: `${currentUser.full_name} (${currentUser.badge_number})`,
        created_at: ts,
        updated_at: ts,
      };
      db.evidence.push(ev);
      for (const p of body.photos || []) {
        if (p?.dataUrl) {
          db.evidence_photos.push({ id: ++db.seq.evidence_photos, evidence_id: id, file_path: p.dataUrl, caption: String(p.caption || '').trim(), uploaded_by: currentUser.id, created_at: ts });
        }
      }
      saveDB(db);
      return jsonRes(201, { evidence: ev });
    }

    const evMatch = pathname.match(/^\/api\/evidence\/(\d+)$/);
    if (evMatch) {
      const ev = db.evidence.find((e) => e.id === Number(evMatch[1]));
      if (!ev) return errRes(404, '找不到該筆證物資料。');
      if (method === 'PUT') {
        if (!hasPerm(currentUser, 'evidence', 'edit')) return errRes(403, '權限不足。');
        const ts = nowISO();
        Object.assign(ev, {
          report_id: body.report_id !== undefined ? (body.report_id ? Number(body.report_id) : null) : ev.report_id,
          suspect_id: body.suspect_id !== undefined ? (body.suspect_id ? Number(body.suspect_id) : null) : ev.suspect_id,
          seized_from_name: String(body.seized_from_name ?? ev.seized_from_name).trim(),
          category: String(body.category ?? ev.category).trim(),
          item_name: String(body.item_name ?? ev.item_name).trim(),
          quantity: String(body.quantity ?? ev.quantity).trim(),
          serial_number: String(body.serial_number ?? ev.serial_number).trim(),
          description: String(body.description ?? ev.description).trim(),
          seized_location: String(body.seized_location ?? ev.seized_location).trim(),
          storage_location: String(body.storage_location ?? ev.storage_location).trim(),
          status: String(body.status ?? ev.status).trim(),
          updated_at: ts,
        });
        if (Array.isArray(body.remove_photo_ids)) {
          const rm = new Set(body.remove_photo_ids.map(Number));
          db.evidence_photos = db.evidence_photos.filter((p) => !(p.evidence_id === ev.id && rm.has(p.id)));
        }
        for (const p of body.new_photos || []) {
          if (p?.dataUrl) {
            db.evidence_photos.push({ id: ++db.seq.evidence_photos, evidence_id: ev.id, file_path: p.dataUrl, caption: String(p.caption || '').trim(), uploaded_by: currentUser.id, created_at: ts });
          }
        }
        saveDB(db);
        return jsonRes(200, { evidence: ev });
      }
      if (method === 'DELETE') {
        if (!hasPerm(currentUser, 'evidence', 'delete')) return errRes(403, '權限不足。');
        db.evidence = db.evidence.filter((e) => e.id !== ev.id);
        db.evidence_photos = db.evidence_photos.filter((p) => p.evidence_id !== ev.id);
        saveDB(db);
        return jsonRes(200, { ok: true });
      }
    }

    // Gangs
    if (pathname === '/api/gangs' && method === 'GET') {
      if (!hasPerm(currentUser, 'gangs', 'view')) return errRes(403, '權限不足。');
      const q = (query.get('q') || '').trim().toLowerCase();
      const gangs = db.gangs
        .map((g) => enrichGang(db, g, currentUser))
        .filter((g) => {
          if (!q) return true;
          return [g.name, g.short_tag, g.territory, g.leaders, g.notes, g.parent_gang?.name || '', ...g.child_gangs.map((c) => c.name)]
            .join(' ')
            .toLowerCase()
            .includes(q);
        });
      return jsonRes(200, { gangs });
    }

    if (pathname === '/api/gangs' && method === 'POST') {
      if (!hasPerm(currentUser, 'gangs', 'create')) return errRes(403, '權限不足。');
      const ts = nowISO();
      const id = ++db.seq.gangs;
      const g = {
        id,
        name: String(body.name || '').trim(),
        short_tag: String(body.short_tag || '').trim(),
        color: String(body.color || '#ef4444').trim(),
        territory: String(body.territory || '').trim(),
        threat_level: String(body.threat_level || '中').trim(),
        leaders: String(body.leaders || '').trim(),
        vehicles_features: String(body.vehicles_features || '').trim(),
        notes: String(body.notes || '').trim(),
        photo_path: body.photo_data || '',
        parent_gang_id: body.parent_gang_id ? Number(body.parent_gang_id) : null,
        created_by: currentUser.id,
        created_at: ts,
        updated_at: ts,
      };
      db.gangs.push(g);
      try {
        syncGangLinks(db, id, body);
      } catch (err) {
        db.gangs = db.gangs.filter((x) => x.id !== id);
        return errRes(400, err.message);
      }
      saveDB(db);
      return jsonRes(201, { gang: enrichGang(db, g, currentUser) });
    }

    const gangMatch = pathname.match(/^\/api\/gangs\/(\d+)$/);
    if (gangMatch) {
      const g = db.gangs.find((x) => x.id === Number(gangMatch[1]));
      if (!g) return errRes(404, '找不到該幫派資料。');
      if (method === 'GET') {
        if (!hasPerm(currentUser, 'gangs', 'view')) return errRes(403, '權限不足。');
        const suspects = db.suspects.filter((s) => s.gang_id === g.id);
        const reports = db.reports.filter((r) => r.gang_id === g.id).map((r) => enrichReport(db, r, currentUser)).filter(Boolean);
        return jsonRes(200, { gang: enrichGang(db, g, currentUser), suspects, reports });
      }
      if (method === 'PUT') {
        if (!hasPerm(currentUser, 'gangs', 'edit')) return errRes(403, '權限不足。');
        try {
          syncGangLinks(db, g.id, body);
        } catch (err) {
          return errRes(400, err.message);
        }
        Object.assign(g, {
          name: String(body.name ?? g.name).trim(),
          short_tag: String(body.short_tag ?? g.short_tag).trim(),
          color: String(body.color ?? g.color).trim(),
          territory: String(body.territory ?? g.territory).trim(),
          threat_level: String(body.threat_level ?? g.threat_level).trim(),
          leaders: String(body.leaders ?? g.leaders).trim(),
          vehicles_features: String(body.vehicles_features ?? g.vehicles_features).trim(),
          notes: String(body.notes ?? g.notes).trim(),
          updated_at: nowISO(),
        });
        if (body.photo_data) g.photo_path = body.photo_data;
        saveDB(db);
        return jsonRes(200, { gang: enrichGang(db, g, currentUser) });
      }
      if (method === 'DELETE') {
        if (!hasPerm(currentUser, 'gangs', 'delete')) return errRes(403, '權限不足。');
        db.gangs = db.gangs.filter((x) => x.id !== g.id);
        for (const other of db.gangs) if (other.parent_gang_id === g.id) other.parent_gang_id = null;
        db.gang_relations = db.gang_relations.filter((r) => r.gang_id !== g.id && r.target_gang_id !== g.id);
        saveDB(db);
        return jsonRes(200, { ok: true });
      }
    }

    return errRes(404, 'API 路徑不存在。');
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const urlStr = typeof input === 'string' ? input : input?.url || '';
    if (urlStr.startsWith('/api/') || urlStr.includes('/api/')) {
      return handleStaticApi(urlStr, init);
    }
    return origFetch(input, init);
  };
})();
