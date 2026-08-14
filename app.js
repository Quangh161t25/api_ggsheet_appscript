const RAW_DEMO = [['Học sinh 10A4-01', '10A4', 8, 4, 0, 9, 8.5, 9.5, 9], ['Học sinh 10A4-02', '10A4', 5, 2, 1, 7.5, 8, 7, 8.5], ['Học sinh 10A4-03', '10A4', 4, 1, 2, 6, 6.5, 7, 6], ['Học sinh 10A4-04', '10A4', 9, 5, 0, 9.5, 9, 10, 9.5], ['Học sinh 10A4-05', '10A4', 3, 0, 3, 5, 6, 5.5, 6], ['Học sinh 10A4-06', '10A4', 7, 3, 0, 8.5, 8, 9, 8.5], ['Học sinh 10A4-07', '10A4', 6, 2, 1, 7, 7.5, 8, 7.5], ['Học sinh 10A4-08', '10A4', 8, 4, 0, 9, 8.5, 9, 9.5], ['Học sinh 10A3-01', '10A3', 7, 3, 0, 8, 8.5, 9, 8], ['Học sinh 10A3-02', '10A3', 9, 5, 0, 9.5, 9, 9.5, 10], ['Học sinh 10A3-03', '10A3', 5, 1, 1, 7, 7.5, 6.5, 7], ['Học sinh 10A3-04', '10A3', 8, 4, 0, 8.5, 9, 8.5, 9], ['Học sinh 10A3-05', '10A3', 4, 1, 2, 6, 6.5, 6, 7], ['Học sinh 10A3-06', '10A3', 6, 2, 0, 8, 7.5, 8.5, 8], ['Học sinh 10A3-07', '10A3', 3, 0, 3, 5.5, 6, 5, 6], ['Học sinh 10A3-08', '10A3', 7, 3, 0, 9, 8.5, 9, 8.5]];
const DEMO = RAW_DEMO.map( (r, i) => ({
    stt: i + 1,
    name: r[0],
    className: r[1],
    callCount: r[2],
    bonus: r[3],
    violation: r[4],
    tx1: r[5],
    tx2: r[6],
    tx3: r[7],
    tx4: r[8]
}));
const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbyUhZ3l1G8TQxKfEj0lWzc4ndMLJX_v0TpkfBo3MuIRQ0zUsPoljDHhu9Tu2irJ-jfe/exec';
const state = {
    students: [],
    settings: {
        teacherName: 'Hoàng Nam',
        className: '10A4'
    },
    currentClass: localStorage.getItem('quanlylop_current_class') || '10A4',
    apiUrl: localStorage.getItem('diemxinh_api_url') || DEFAULT_API_URL,
    writeKey: localStorage.getItem('quanlylop_write_key') || ''
};
const $ = (q, r=document) => r.querySelector(q)
  , $$ = (q, r=document) => [...r.querySelectorAll(q)];
const esc = t => String(t ?? '').replace(/[&<>'\"]/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '\"': '&quot;'
}[c]));
const initials = n => n.trim().split(/\s+/).slice(-2).map(x => x[0]).join('').toUpperCase();
const scoreKeys = ['tx1', 'tx2', 'tx3', 'tx4'];
const scoreValues = s => scoreKeys.map(k => Number(s[k])).filter( (n, i) => s[scoreKeys[i]] !== '' && s[scoreKeys[i]] != null && Number.isFinite(n));
const average = s => {
    const a = scoreValues(s);
    return a.length ? a.reduce( (x, y) => x + y, 0) / a.length : null
}
;
const fmt = n => n === null || !Number.isFinite(Number(n)) ? '—' : Number(n).toFixed(1);
const currentStudents = () => state.students.filter(s => s.className === state.currentClass);

document.addEventListener('DOMContentLoaded', init);
function init() {
    $('#todayText').textContent = new Intl.DateTimeFormat('vi-VN',{
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    }).format(new Date());
    bindEvents();
    loadData();
    setInterval( () => {
        if (state.apiUrl && document.visibilityState === 'visible')
            loadData(false, true)
    }
    , 60000);
    document.addEventListener('visibilitychange', () => {
        if (state.apiUrl && document.visibilityState === 'visible')
            loadData(false, true)
    }
    );
}
function bindEvents() {
    $$('.nav-item[data-page]').forEach(b => b.onclick = () => showPage(b.dataset.page));
    $$('[data-go]').forEach(b => b.onclick = () => showPage(b.dataset.go));
    $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
    $('#refreshBtn').onclick = () => loadData(true);
    $('#quickAddBtn').onclick = () => openStudent();
    $('#addStudentBtn').onclick = () => openStudent();
    $('#openSettings').onclick = openSettings;
    $('#classSwitchBtn').onclick = openClassModal;
    $('#classOptions').onclick = chooseClass;
    $$('[data-close]').forEach(b => b.onclick = () => closeModal(b.dataset.close));
    $$('.modal-backdrop').forEach(m => m.onclick = e => {
        if (e.target === m)
            closeModal(m.id)
    }
    );
    $('#studentForm').onsubmit = saveStudent;
    $('#settingsForm').onsubmit = saveSettings;
    $('#testConnectionBtn').onclick = testConnection;
    $('#studentSearch').oninput = renderStudents;
    $('#gradeSearch').oninput = renderLesson;
    $('#reportSearch').oninput = renderReports;
    $('#studentGrid').onclick = studentAction;
    $('#exportCsvBtn').onclick = exportCsv;
    document.onkeydown = e => {
        if (e.key === 'Escape')
            $$('.modal-backdrop:not([hidden])').forEach(m => closeModal(m.id))
    }
    ;
}
async function loadData(manual=false, background=false) {
    if (!background)
        setLoading(true);
    try {
        if (state.apiUrl) {
            const d = await apiGet('bootstrap');
            state.students = d.students || [];
            state.settings = {
                ...state.settings,
                ...d.settings
            };
            setSync(true);
            if (manual)
                toast('Đã tải dữ liệu mới nhất.', 'success')
        } else {
            state.students = JSON.parse(localStorage.getItem('quanlylop_students') || 'null') || structuredClone(DEMO);
            state.settings = {
                ...state.settings,
                ...JSON.parse(localStorage.getItem('quanlylop_settings') || '{}')
            };
            setSync(false)
        }
        if (!state.students.some(s => s.className === state.currentClass))
            state.currentClass = state.students[0]?.className || '10A4';
        renderAll();
    } catch (e) {
        setSync(false, true);
        const c = JSON.parse(localStorage.getItem('quanlylop_cache') || 'null');
        if (c) {
            state.students = c.students || [];
            state.settings = {
                ...state.settings,
                ...c.settings
            };
            renderAll()
        }
        if (!background)
            toast('Không tải được Google Sheet. Đang dùng dữ liệu gần nhất.', 'error')
    } finally {
        if (!background)
            setLoading(false)
    }
}
function renderAll() {
    localStorage.setItem('quanlylop_cache', JSON.stringify({
        students: state.students,
        settings: state.settings
    }));
    $('#teacherNameSide').textContent = `Thầy ${state.settings.teacherName}`;
    $('#teacherNameHero').textContent = state.settings.teacherName;
    $('#classNameSide').textContent = `Lớp ${state.currentClass}`;
    $('#currentClassLabel').textContent = state.currentClass;
    renderDashboard();
    renderStudents();
    renderLesson();
    renderReports();
}
function renderDashboard() {
    const students = currentStudents()
      , avgs = students.map(average).filter(x => x !== null)
      , scores = students.flatMap(scoreValues)
      , mean = avgs.length ? avgs.reduce( (a, b) => a + b, 0) / avgs.length : null;
    $('#studentCount').textContent = students.length;
    $('#genderSummary').textContent = `Lớp ${state.currentClass}`;
    $('#classAverage').textContent = fmt(mean);
    $('#averageHint').textContent = mean === null ? 'Chưa có dữ liệu điểm' : mean >= 8 ? 'Kết quả rất đáng khen!' : 'Cùng lớp cố gắng thêm nhé';
    $('#goodRate').textContent = scores.length ? Math.round(scores.filter(x => x >= 8).length / scores.length * 100) : '—';
    $('#subjectCount').textContent = 4;
    const groups = [['Xuất sắc', 9, '#2eae73'], ['Tốt', 8, '#1769d2'], ['Khá', 6.5, '#7164d9'], ['Cần cố gắng', -1, '#ffad2f']]
      , counts = groups.map( (g, i) => avgs.filter(x => x >= g[1] && (i === 0 || x < groups[i - 1][1])).length);
    $('#distributionChart').innerHTML = groups.map( (g, i) => `<div class="dist-row"><span>${g[0]}</span><div class="dist-track"><div class="dist-fill" style="width:${avgs.length ? counts[i] / avgs.length * 100 : 0}%;background:${g[2]}"></div></div><b>${counts[i]}</b></div>`).join('');
    const att = students.map(s => ({
        ...s,
        avg: average(s)
    })).filter(s => s.avg !== null && (s.avg < 6.5 || Number(s.violation) > 1)).sort( (a, b) => a.avg - b.avg).slice(0, 4);
    $('#attentionList').innerHTML = att.length ? att.map(s => `<button class="attention-item detail-link" data-detail="${s.stt}"><div class="student-avatar">${initials(s.name)}</div><div><b>${esc(s.name)}</b><small>${s.violation || 0} lần vi phạm • ${s.callCount || 0} lần gọi tên</small></div><span class="score-pill">${fmt(s.avg)}</span></button>`).join('') : '<div class="empty-state"><span>🌈</span>Chưa có học sinh nào cần chú ý.</div>';
    $$('[data-detail]', $('#attentionList')).forEach(b => b.onclick = () => openDetail(b.dataset.detail));
}
function renderStudents() {
    const all = currentStudents()
      , q = $('#studentSearch').value.trim().toLowerCase()
      , list = all.filter(s => s.name.toLowerCase().includes(q));
    $('#studentResultCount').textContent = `Hiển thị ${list.length}/${all.length} học sinh lớp ${state.currentClass}`;
    $('#studentGrid').innerHTML = list.length ? list.map(s => `<article class="student-card"><div class="student-avatar">${initials(s.name)}</div><div><h3>${esc(s.name)}</h3><p>${esc(s.className)} • STT ${s.stt}</p></div><span class="score-pill">TB ${fmt(average(s))}</span><div class="student-meta"><span class="meta-chip">🙋 ${s.callCount || 0} lần gọi</span><span class="meta-chip">⭐ +${s.bonus || 0} điểm</span><span class="meta-chip">⚠️ ${s.violation || 0} vi phạm</span></div><div class="card-actions"><button class="small-btn detail-btn" data-action="detail" data-id="${s.stt}">Xem chi tiết</button><button class="small-btn" data-action="edit" data-id="${s.stt}">Sửa</button><button class="small-btn danger" data-action="delete" data-id="${s.stt}">Xóa</button></div></article>`).join('') : '<div class="panel empty-state"><span>🔎</span>Không tìm thấy học sinh.</div>';
}
function renderLesson() {
    const q = $('#gradeSearch').value.trim().toLowerCase()
      , list = currentStudents().filter(s => s.name.toLowerCase().includes(q));
    $('#gradeTableBody').innerHTML = list.map(s => `<tr><td><b>${s.stt}</b></td><td><button class="student-name-link" data-detail="${s.stt}"><span class="student-avatar">${initials(s.name)}</span><b>${esc(s.name)}</b></button></td><td>${esc(s.className)}</td>${['callCount', 'bonus', 'violation', 'tx1', 'tx2', 'tx3', 'tx4'].map(k => `<td><span class="readonly-value ${k === 'violation' && Number(s[k]) > 1 ? 'warning' : ''}">${esc(s[k] ?? '—')}</span></td>`).join('')}</tr>`).join('');
    $$('[data-detail]', $('#gradeTableBody')).forEach(b => b.onclick = () => openDetail(b.dataset.detail));
}
function renderReports() {
    const q = $('#reportSearch').value.trim().toLowerCase()
      , rows = currentStudents().filter(s => s.name.toLowerCase().includes(q))
      , vals = rows.map(average).filter(x => x !== null);
    $('#highestAverage').textContent = vals.length ? fmt(Math.max(...vals)) : '—';
    $('#lowestAverage').textContent = vals.length ? fmt(Math.min(...vals)) : '—';
    $('#passRate').textContent = vals.length ? `${Math.round(vals.filter(x => x >= 5).length / vals.length * 100)}%` : '—';
    $('#reportTableBody').innerHTML = rows.map(s => {
        const a = average(s)
          , count = scoreValues(s).length
          , rank = a === null ? ['Chưa có điểm', 'average'] : a >= 9 ? ['Xuất sắc', 'excellent'] : a >= 8 ? ['Tốt', 'good'] : a >= 6.5 ? ['Khá', 'good'] : a >= 5 ? ['Đạt', 'average'] : ['Cần cố gắng', 'weak'];
        return `<tr><td><button class="student-name-link" data-detail="${s.stt}"><span class="student-avatar">${initials(s.name)}</span><b>${esc(s.name)}</b></button></td><td>${count}/4</td><td><b>${fmt(a)}</b></td><td><span class="rank ${rank[1]}">${rank[0]}</span></td><td><div class="progress-cell"><div class="mini-track"><i style="width:${a === null ? 0 : a * 10}%"></i></div><span>${a === null ? 0 : Math.round(a * 10)}%</span></div></td></tr>`
    }
    ).join('');
    $$('[data-detail]', $('#reportTableBody')).forEach(b => b.onclick = () => openDetail(b.dataset.detail));
}
function openDetail(id) {
    const s = state.students.find(x => String(x.stt) === String(id));
    if (!s)
        return;
    const a = average(s)
      , rank = a === null ? 'Chưa có điểm' : a >= 9 ? 'Xuất sắc' : a >= 8 ? 'Tốt' : a >= 6.5 ? 'Khá' : a >= 5 ? 'Đạt' : 'Cần cố gắng';
    $('#detailName').textContent = s.name;
    $('#detailContent').innerHTML = `<div class="detail-hero"><div class="detail-avatar">${initials(s.name)}</div><div><b>${esc(s.name)}</b><span>Lớp ${esc(s.className)} • STT ${s.stt}</span></div><div class="detail-average"><small>Điểm TB</small><strong>${fmt(a)}</strong><em>${rank}</em></div></div><form id="detailEditForm" class="detail-edit-form"><input type="hidden" name="stt" value="${s.stt}"><div class="detail-edit-head"><div><h3>Thông tin cần cập nhật</h3><p>Thay đổi tại đây sẽ ghi vào đúng dòng trong Google Sheet.</p></div><span>✏️ Có thể chỉnh sửa</span></div><div class="detail-fields"><label>Họ và tên<input name="name" required value="${esc(s.name)}"></label><label>Lớp<input name="className" required value="${esc(s.className)}"></label><label>Số lần gọi tên<input name="callCount" type="number" min="0" step="1" required value="${s.callCount || 0}"></label><label>Điểm cộng<input name="bonus" type="number" min="0" step="1" required value="${s.bonus || 0}"></label><label>Số lần vi phạm<input name="violation" type="number" min="0" step="1" required value="${s.violation || 0}"></label></div><div class="detail-section"><div class="detail-section-title"><h3>Điểm thường xuyên</h3><span>✏️ Có thể cập nhật</span></div><div class="score-edit-grid">${scoreKeys.map( (k, i) => `<label>TX${i + 1}<input name="${k}" type="number" min="0" max="10" step="0.1" value="${esc(s[k] ?? '')}"></label>`).join('')}</div></div><div class="detail-note"><b>💡 Nhận định nhanh</b><p>${a === null ? 'Chưa đủ dữ liệu để nhận định.' : a >= 8 && Number(s.violation) <= 1 ? 'Học tập tốt, tham gia tiết học tích cực. Tiếp tục duy trì nhé!' : Number(s.violation) > 1 ? 'Cần trao đổi nhẹ nhàng về nề nếp và động viên em tham gia tích cực hơn.' : 'Kết quả đang tiến bộ; nên khích lệ em phát biểu và củng cố kiến thức thường xuyên.'}</p></div><div class="detail-save"><button type="button" class="ghost-btn" data-close-detail>Đóng</button><button type="submit" class="primary-btn">✓ Lưu vào Google Sheet</button></div></form>`;
    $('#detailEditForm').onsubmit = saveDetail;
    $('#detailContent [data-close-detail]').onclick = () => closeModal('detailModal');
    openModal('detailModal');
}
async function saveDetail(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget)
      , stt = Number(form.get('stt'))
      , old = state.students.find(x => Number(x.stt) === stt);
    if (!old)
        return;
    const updated = {
        ...old,
        name: String(form.get('name')).trim(),
        className: String(form.get('className')).trim(),
        callCount: Number(form.get('callCount')),
        bonus: Number(form.get('bonus')),
        violation: Number(form.get('violation'))
    };
    scoreKeys.forEach(k => updated[k] = form.get(k) === '' ? '' : Number(form.get(k)));
    if ([updated.callCount, updated.bonus, updated.violation].some(x => x < 0 || !Number.isInteger(x))) {
        toast('Các chỉ số cần là số nguyên không âm.', 'error');
        return
    }
    if (scoreKeys.some(k => updated[k] !== '' && (updated[k] < 0 || updated[k] > 10))) {
        toast('Điểm TX phải từ 0 đến 10.', 'error');
        return
    }
    setLoading(true);
    try {
        await persist('saveRows', {
            records: [updated]
        });
        const i = state.students.findIndex(x => Number(x.stt) === stt);
        state.students[i] = updated;
        state.currentClass = updated.className;
        localStorage.setItem('quanlylop_current_class', state.currentClass);
        saveLocal();
        renderAll();
        closeModal('detailModal');
        toast('Đã cập nhật học sinh trên Google Sheet!', 'success')
    } catch (err) {
        toast(err.message || 'Không thể cập nhật học sinh.', 'error')
    } finally {
        setLoading(false)
    }
}
function openClassModal() {
    const classes = [...new Set(state.students.map(s => s.className))].sort();
    $('#classOptions').innerHTML = classes.map(c => `<button class="class-option ${c === state.currentClass ? 'active' : ''}" data-class="${esc(c)}"><span>🏫</span><div><b>Lớp ${esc(c)}</b><small>${state.students.filter(s => s.className === c).length} học sinh</small></div><em>${c === state.currentClass ? '✓' : ''}</em></button>`).join('');
    openModal('classModal')
}
function chooseClass(e) {
    const b = e.target.closest('[data-class]');
    if (!b)
        return;
    state.currentClass = b.dataset.class;
    localStorage.setItem('quanlylop_current_class', state.currentClass);
    closeModal('classModal');
    renderAll();
    toast(`Đang xem lớp ${state.currentClass}.`, 'success')
}
function openStudent(s=null) {
    $('#studentModalTitle').textContent = s ? 'Cập nhật học sinh' : 'Thêm học sinh';
    $('#studentForm').reset();
    $('#studentId').value = s?.stt || '';
    $('#studentName').value = s?.name || '';
    $('#studentClass').value = s?.className || state.currentClass;
    openModal('studentModal')
}
async function saveStudent(e) {
    e.preventDefault();
    const id = $('#studentId').value
      , s = id ? {
        ...state.students.find(x => String(x.stt) === id)
    } : {
        stt: nextStt(),
        callCount: 0,
        bonus: 0,
        violation: 0,
        tx1: '',
        tx2: '',
        tx3: '',
        tx4: ''
    };
    s.name = $('#studentName').value.trim();
    s.className = $('#studentClass').value.trim();
    setLoading(true);
    try {
        await persist(id ? 'saveRows' : 'addStudent', id ? {
            records: [s]
        } : {
            student: s
        });
        const i = state.students.findIndex(x => String(x.stt) === id);
        if (i >= 0)
            state.students[i] = s;
        else
            state.students.push(s);
        state.currentClass = s.className;
        saveLocal();
        renderAll();
        closeModal('studentModal');
        toast(id ? 'Đã cập nhật học sinh.' : 'Đã thêm học sinh mới!', 'success')
    } catch (err) {
        toast(err.message, 'error')
    } finally {
        setLoading(false)
    }
}
function studentAction(e) {
    const b = e.target.closest('[data-action]');
    if (!b)
        return;
    const s = state.students.find(x => String(x.stt) === b.dataset.id);
    if (b.dataset.action === 'detail')
        openDetail(s.stt);
    else if (b.dataset.action === 'edit')
        openStudent(s);
    else
        deleteStudent(s)
}
async function deleteStudent(s) {
    if (!confirm(`Xóa ${s.name} khỏi lớp ${s.className}?`))
        return;
    setLoading(true);
    try {
        await persist('deleteStudent', {
            stt: s.stt
        });
        state.students = state.students.filter(x => x.stt !== s.stt);
        saveLocal();
        renderAll();
        toast('Đã xóa học sinh.', 'success')
    } catch (e) {
        toast(e.message, 'error')
    } finally {
        setLoading(false)
    }
}
function openSettings() {
    $('#settingTeacher').value = state.settings.teacherName;
    $('#settingClass').value = state.currentClass;
    $('#apiUrl').value = state.apiUrl;
    $('#writeKey').value = state.writeKey;
    $('#connectionTest').className = 'connection-test';
    $('#connectionTest').textContent = '🔒 URL và mã chỉnh sửa chỉ được lưu trên thiết bị này.';
    openModal('settingsModal')
}
async function testConnection() {
    const url = $('#apiUrl').value.trim()
      , box = $('#connectionTest');
    if (!url) {
        box.className = 'connection-test error';
        box.textContent = 'Vui lòng dán URL Web App trước.';
        return
    }
    box.textContent = '⏳ Đang thử kết nối...';
    try {
        const d = await (await fetch(`${url}?action=ping&t=${Date.now()}`)).json();
        if (!d.success)
            throw Error();
        box.className = 'connection-test success';
        box.textContent = '✓ Kết nối thành công với Google Apps Script!'
    } catch (e) {
        box.className = 'connection-test error';
        box.textContent = 'Không kết nối được. Kiểm tra URL và quyền triển khai “Anyone”.'
    }
}
async function saveSettings(e) {
    e.preventDefault();
    state.apiUrl = $('#apiUrl').value.trim();
    state.writeKey = $('#writeKey').value.trim();
    localStorage.setItem('diemxinh_api_url', state.apiUrl);
    localStorage.setItem('quanlylop_write_key', state.writeKey);
    state.settings = {
        teacherName: $('#settingTeacher').value.trim() || 'Hoàng Nam',
        className: $('#settingClass').value.trim() || state.currentClass
    };
    try {
        if (state.apiUrl && state.writeKey)
            await apiPost('saveSettings', {
                settings: state.settings
            });
        saveLocal();
        closeModal('settingsModal');
        renderAll();
        toast('Đã lưu cài đặt.', 'success')
    } catch (e) {
        toast(e.message || 'Đã lưu cài đặt trên thiết bị nhưng chưa ghi được lên Sheet.', 'error')
    }
}
function nextStt() {
    return state.students.length ? Math.max(...state.students.map(s => Number(s.stt) || 0)) + 1 : 1
}
function showPage(p) {
    $$('.page').forEach(x => x.classList.remove('active'));
    $(`#${p}Page`).classList.add('active');
    $$('.nav-item[data-page]').forEach(x => x.classList.toggle('active', x.dataset.page === p));
    $('#pageTitle').textContent = {
        dashboard: 'Tổng quan',
        students: 'Học sinh',
        gradebook: 'Trong tiết',
        reports: 'Thống kê'
    }[p];
    $('#sidebar').classList.remove('open');
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    })
}
function openModal(id) {
    $('#' + id).hidden = false;
    document.body.style.overflow = 'hidden'
}
function closeModal(id) {
    $('#' + id).hidden = true;
    document.body.style.overflow = ''
}
function setLoading(x) {
    document.body.classList.toggle('loading', x)
}
function setSync(on, err=false) {
    $('#syncOrb').classList.toggle('online', on);
    $('#syncTitle').textContent = on ? 'Đã đồng bộ' : err ? 'Mất kết nối' : 'Dữ liệu mẫu';
    $('#syncText').textContent = on ? 'Google Sheet đang hoạt động' : err ? 'Kiểm tra Apps Script' : 'Chưa kết nối Google Sheet'
}
let tt;
function toast(m, t='') {
    const e = $('#toast');
    e.textContent = m;
    e.className = `toast show ${t}`;
    clearTimeout(tt);
    tt = setTimeout( () => e.className = 'toast', 3000)
}
function saveLocal() {
    if (!state.apiUrl) {
        localStorage.setItem('quanlylop_students', JSON.stringify(state.students));
        localStorage.setItem('quanlylop_settings', JSON.stringify(state.settings))
    }
}
async function persist(a, p) {
    return state.apiUrl ? apiPost(a, p) : {
        success: true
    }
}
async function apiGet(a) {
    const d = await (await fetch(`${state.apiUrl}?action=${a}&t=${Date.now()}`)).json();
    if (!d.success)
        throw Error(d.message || 'API lỗi');
    return d.data
}
async function apiPost(a, p) {
    if (!state.writeKey)
        throw Error('Vui lòng nhập mã chỉnh sửa trong Cài đặt.');
    const d = await (await fetch(state.apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify({
            action: a,
            writeKey: state.writeKey,
            ...p
        })
    })).json();
    if (!d.success)
        throw Error(d.message || 'API lỗi');
    return d.data
}
function exportCsv() {
    const heads = ['STT', 'Họ tên', 'Lớp', 'Số lần gọi tên', 'Điểm cộng', 'Số lần vi phạm', 'TX1', 'TX2', 'TX3', 'TX4']
      , rows = [heads, ...currentStudents().map(s => [s.stt, s.name, s.className, s.callCount, s.bonus, s.violation, s.tx1, s.tx2, s.tx3, s.tx4])]
      , csv = '\ufeff' + rows.map(r => r.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
      , blob = new Blob([csv],{
        type: 'text/csv;charset=utf-8'
    })
      , a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `quan-ly-lop-${state.currentClass}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Đã tạo báo cáo lớp ${state.currentClass}.`, 'success')
}
