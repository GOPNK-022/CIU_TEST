(function () {
  const STORAGE_KEY = 'ciu_mdt_static_db_v1';
  const SESSION_KEY = 'ciu_mdt_static_uid';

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

  function createSeedState() {
    const ts = nowISO();
    const yymmdd = getYYMMDD();
    return {
      seq: { users: 4, gangs: 2, suspects: 2, reports: 3, report_photos: 0, evidence: 2, evidence_photos: 0 },
      users: [
        { id: 1, username: 'commander', password: 'ciu1234', full_name: '陳志遠 (Marcus Chen)', badge_number: 'CIU-01', rank: 'Commander', active: true, created_at: ts, last_login_at: ts },
        { id: 2, username: 'supervisor', password: 'ciu1234', full_name: '林柏宇 (Ethan Lin)', badge_number: 'CIU-02', rank: 'Supervisor', active: true, created_at: ts, last_login_at: null },
        { id: 3, username: 'deputy', password: 'ciu1234', full_name: '張雅婷 (Claire Chang)', badge_number: 'CIU-03', rank: 'Deputy Supervisor', active: true, created_at: ts, last_login_at: null },
        { id: 4, username: 'member1', password: 'ciu1234', full_name: '王建宏 (Kevin Wang)', badge_number: 'CIU-11', rank: 'Member', active: true, created_at: ts, last_login_at: null },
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
          created_by: 2,
          created_at: ts,
          updated_at: ts,
        },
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
      if (raw) return JSON.parse(raw);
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
    return {
      rank_level: level,
      rank_label: RANKS[user.rank]?.label || user.rank,
      rank_short: RANKS[user.rank]?.shortLabel || user.rank,
      can_create_report: level >= 1,
      can_edit_all_reports: level >= 2,
      can_delete_reports: level >= 2,
      can_manage_gangs: level >= 2,
      can_edit_evidence: level >= 2,
      can_delete_evidence: level >= 2,
      can_delete_suspects: level >= 2,
      can_manage_members: level >= 3,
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
    if (!user || !user.active || !report) return false;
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
    return canViewReport(user, report) && (getRankLevel(user.rank) >= 2 || report.created_by === user.id);
  }

  function canDeleteReport(user, report) {
    return canViewReport(user, report) && getRankLevel(user.rank) >= 2;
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
      if (!user || user.password !== String(body.password || '')) {
        return errRes(401, '帳號或密碼錯誤。');
      }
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
      return jsonRes(200, { user: sanitizeUser(currentUser), ranks: RANKS, visibility_modes: VISIBILITY_MODES });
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
      if (getRankLevel(currentUser.rank) < 3) return errRes(403, '權限不足：僅限部門主管以上人員管理成員權限。');
      const members = [...db.users]
        .sort((a, b) => getRankLevel(b.rank) - getRankLevel(a.rank) || a.id - b.id)
        .map(sanitizeUser);
      return jsonRes(200, { members });
    }

    if (pathname === '/api/members' && method === 'POST') {
      if (getRankLevel(currentUser.rank) < 3) return errRes(403, '權限不足。');
      const rank = String(body.rank || 'Member');
      if (rank === 'Commander' && getRankLevel(currentUser.rank) < 4) {
        return errRes(403, '僅限部門長可指派 Commander 職階。');
      }
      if (db.users.some((u) => u.username === body.username)) return errRes(409, '此登入帳號已存在。');
      const id = ++db.seq.users;
      const newUser = {
        id,
        username: String(body.username).trim(),
        password: String(body.password),
        full_name: String(body.full_name).trim(),
        badge_number: String(body.badge_number).trim(),
        rank,
        active: true,
        created_at: nowISO(),
        last_login_at: null,
      };
      db.users.push(newUser);
      saveDB(db);
      return jsonRes(201, { member: sanitizeUser(newUser) });
    }

    const memberMatch = pathname.match(/^\/api\/members\/(\d+)$/);
    if (memberMatch && method === 'PATCH') {
      if (getRankLevel(currentUser.rank) < 3) return errRes(403, '權限不足。');
      const target = db.users.find((u) => u.id === Number(memberMatch[1]));
      if (!target) return errRes(404, '找不到該成員帳號。');
      if (target.rank === 'Commander' && getRankLevel(currentUser.rank) < 4) {
        return errRes(403, '主管無法修改部門長帳號。');
      }
      if (body.rank === 'Commander' && getRankLevel(currentUser.rank) < 4) {
        return errRes(403, '僅限部門長可指派 Commander 職階。');
      }
      if (body.full_name !== undefined) target.full_name = String(body.full_name).trim();
      if (body.badge_number !== undefined) target.badge_number = String(body.badge_number).trim();
      if (body.rank !== undefined) target.rank = String(body.rank);
      if (body.active !== undefined) target.active = Boolean(body.active);
      if (body.reset_password) target.password = String(body.reset_password);
      saveDB(db);
      return jsonRes(200, { member: sanitizeUser(target) });
    }

    // Reports
    if (pathname === '/api/reports/next-number' && method === 'GET') {
      return jsonRes(200, { case_number: nextNumber(db.reports, 'case_number', 'CASE') });
    }

    if (pathname === '/api/reports' && method === 'GET') {
      const status = query.get('status') || '';
      const q = (query.get('q') || '').trim().toLowerCase();
      const reports = [...db.reports]
        .reverse()
        .map((r) => enrichReport(db, r, currentUser))
        .filter(Boolean)
        .filter((r) => (!status || r.status === status))
        .filter((r) => {
          if (!q) return true;
          const hay = [
            r.case_number,
            r.title,
            r.handling_officer,
            r.summary,
            r.process_log,
            r.suspect_names_extra,
            r.gang?.name || '',
            ...r.suspects.map((s) => `${s.name} ${s.alias} ${s.cid}`),
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        });
      return jsonRes(200, { reports });
    }

    if (pathname === '/api/reports' && method === 'POST') {
      const case_number = String(body.case_number || '').trim() || nextNumber(db.reports, 'case_number', 'CASE');
      if (db.reports.some((r) => r.case_number === case_number)) return errRes(409, `案件編號 ${case_number} 已存在。`);
      const ts = nowISO();
      const id = ++db.seq.reports;
      const summary = String(body.summary || '').trim();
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
          db.report_photos.push({
            id: ++db.seq.report_photos,
            report_id: id,
            file_path: p.dataUrl,
            caption: String(p.caption || '').trim(),
            uploaded_by: currentUser.id,
            created_at: ts,
          });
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
        if (!canEditReport(currentUser, report)) return errRes(403, '權限不足：編輯全部報告需副主管以上權限。');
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
            db.report_photos.push({
              id: ++db.seq.report_photos,
              report_id: report.id,
              file_path: p.dataUrl,
              caption: String(p.caption || '').trim(),
              uploaded_by: currentUser.id,
              created_at: ts,
            });
          }
        }
        saveDB(db);
        return jsonRes(200, { report: enrichReport(db, report, currentUser) });
      }
      if (method === 'DELETE') {
        if (!canDeleteReport(currentUser, report)) return errRes(403, '權限不足：刪除報告需副主管以上權限。');
        db.reports = db.reports.filter((r) => r.id !== report.id);
        db.report_photos = db.report_photos.filter((p) => p.report_id !== report.id);
        saveDB(db);
        return jsonRes(200, { ok: true });
      }
    }

    // Photos
    if (pathname === '/api/photos' && method === 'GET') {
      const source = query.get('source') || '';
      const q = (query.get('q') || '').trim().toLowerCase();
      const photos = [];
      if (!source || source === 'report') {
        for (const p of [...db.report_photos].reverse()) {
          const r = db.reports.find((x) => x.id === p.report_id);
          if (!r || !canViewReport(currentUser, r)) continue;
          const item = {
            uid: `report-${p.id}`,
            source: 'report',
            file_path: p.file_path,
            caption: p.caption || r.title,
            ref_id: r.id,
            ref_code: r.case_number,
            ref_title: r.title,
            created_at: p.created_at,
          };
          if (!q || `${item.ref_code} ${item.ref_title} ${item.caption}`.toLowerCase().includes(q)) photos.push(item);
        }
      }
      if (!source || source === 'evidence') {
        for (const p of [...db.evidence_photos].reverse()) {
          const ev = db.evidence.find((x) => x.id === p.evidence_id);
          if (!ev) continue;
          const r = ev.report_id ? db.reports.find((x) => x.id === ev.report_id) : null;
          if (r && !canViewReport(currentUser, r)) continue;
          const item = {
            uid: `evidence-${p.id}`,
            source: 'evidence',
            file_path: p.file_path,
            caption: p.caption || ev.item_name,
            ref_id: ev.id,
            ref_code: ev.evidence_number,
            ref_title: ev.item_name,
            case_number: r?.case_number || null,
            created_at: p.created_at,
          };
          if (!q || `${item.ref_code} ${item.ref_title} ${item.caption}`.toLowerCase().includes(q)) photos.push(item);
        }
      }
      photos.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return jsonRes(200, { photos });
    }

    // Suspects
    if (pathname === '/api/suspects' && method === 'GET') {
      const q = (query.get('q') || '').trim().toLowerCase();
      const suspects = [...db.suspects]
        .reverse()
        .map((s) => {
          const g = s.gang_id ? db.gangs.find((x) => x.id === s.gang_id) : null;
          const repCnt = db.reports.filter((r) => (r.suspect_ids || []).includes(s.id) && canViewReport(currentUser, r)).length;
          const evCnt = db.evidence.filter((e) => e.suspect_id === s.id).length;
          return { ...s, gang_name: g?.name || '', gang_color: g?.color || '', report_count: repCnt, evidence_count: evCnt };
        })
        .filter((s) => {
          if (!q) return true;
          return `${s.name} ${s.alias} ${s.cid} ${s.fingerprint || ''} ${s.phone || ''} ${s.gang_name} ${s.status} ${s.notes}`
            .toLowerCase()
            .includes(q);
        });
      return jsonRes(200, { suspects });
    }

    if (pathname === '/api/suspects' && method === 'POST') {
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
        const g = s.gang_id ? db.gangs.find((x) => x.id === s.gang_id) : null;
        const reports = db.reports
          .filter((r) => (r.suspect_ids || []).includes(s.id))
          .map((r) => enrichReport(db, r, currentUser))
          .filter(Boolean);
        const evidence = db.evidence.filter((e) => e.suspect_id === s.id);
        return jsonRes(200, { suspect: { ...s, gang_name: g?.name || '', gang_color: g?.color || '' }, reports, evidence });
      }
      if (method === 'PUT') {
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
        if (getRankLevel(currentUser.rank) < 2) return errRes(403, '權限不足。');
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
            can_edit: getRankLevel(currentUser.rank) >= 2,
            can_delete: getRankLevel(currentUser.rank) >= 2,
          };
        })
        .filter((e) => {
          if (!q) return true;
          return `${e.evidence_number} ${e.item_name} ${e.serial_number} ${e.category} ${e.seized_from_name} ${e.suspect_name} ${e.case_number || ''}`
            .toLowerCase()
            .includes(q);
        });
      return jsonRes(200, { evidence });
    }

    if (pathname === '/api/evidence' && method === 'POST') {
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
          db.evidence_photos.push({
            id: ++db.seq.evidence_photos,
            evidence_id: id,
            file_path: p.dataUrl,
            caption: String(p.caption || '').trim(),
            uploaded_by: currentUser.id,
            created_at: ts,
          });
        }
      }
      saveDB(db);
      return jsonRes(201, { evidence: ev });
    }

    const evMatch = pathname.match(/^\/api\/evidence\/(\d+)$/);
    if (evMatch) {
      const ev = db.evidence.find((e) => e.id === Number(evMatch[1]));
      if (!ev) return errRes(404, '找不到該筆證物資料。');
      if (getRankLevel(currentUser.rank) < 2) return errRes(403, '權限不足：需副主管以上權限。');
      if (method === 'PUT') {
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
            db.evidence_photos.push({
              id: ++db.seq.evidence_photos,
              evidence_id: ev.id,
              file_path: p.dataUrl,
              caption: String(p.caption || '').trim(),
              uploaded_by: currentUser.id,
              created_at: ts,
            });
          }
        }
        saveDB(db);
        return jsonRes(200, { evidence: ev });
      }
      if (method === 'DELETE') {
        db.evidence = db.evidence.filter((e) => e.id !== ev.id);
        db.evidence_photos = db.evidence_photos.filter((p) => p.evidence_id !== ev.id);
        saveDB(db);
        return jsonRes(200, { ok: true });
      }
    }

    // Gangs
    if (pathname === '/api/gangs' && method === 'GET') {
      const q = (query.get('q') || '').trim().toLowerCase();
      const gangs = db.gangs
        .map((g) => ({
          ...g,
          suspect_count: db.suspects.filter((s) => s.gang_id === g.id).length,
          report_count: db.reports.filter((r) => r.gang_id === g.id && canViewReport(currentUser, r)).length,
        }))
        .filter((g) => (!q || `${g.name} ${g.short_tag} ${g.territory} ${g.leaders} ${g.notes}`.toLowerCase().includes(q)));
      return jsonRes(200, { gangs });
    }

    if (pathname === '/api/gangs' && method === 'POST') {
      if (getRankLevel(currentUser.rank) < 2) return errRes(403, '權限不足：建立幫派資料需副主管以上權限。');
      const ts = nowISO();
      const g = {
        id: ++db.seq.gangs,
        name: String(body.name || '').trim(),
        short_tag: String(body.short_tag || '').trim(),
        color: String(body.color || '#ef4444').trim(),
        territory: String(body.territory || '').trim(),
        threat_level: String(body.threat_level || '中').trim(),
        leaders: String(body.leaders || '').trim(),
        vehicles_features: String(body.vehicles_features || '').trim(),
        notes: String(body.notes || '').trim(),
        photo_path: body.photo_data || '',
        created_by: currentUser.id,
        created_at: ts,
        updated_at: ts,
      };
      db.gangs.push(g);
      saveDB(db);
      return jsonRes(201, { gang: g });
    }

    const gangMatch = pathname.match(/^\/api\/gangs\/(\d+)$/);
    if (gangMatch) {
      const g = db.gangs.find((x) => x.id === Number(gangMatch[1]));
      if (!g) return errRes(404, '找不到該幫派資料。');
      if (method === 'GET') {
        const suspects = db.suspects.filter((s) => s.gang_id === g.id);
        const reports = db.reports
          .filter((r) => r.gang_id === g.id)
          .map((r) => enrichReport(db, r, currentUser))
          .filter(Boolean);
        return jsonRes(200, { gang: g, suspects, reports });
      }
      if (getRankLevel(currentUser.rank) < 2) return errRes(403, '權限不足。');
      if (method === 'PUT') {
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
        return jsonRes(200, { gang: g });
      }
      if (method === 'DELETE') {
        db.gangs = db.gangs.filter((x) => x.id !== g.id);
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
