const accountColumns = 'account_no,fname,mname,lname,mobile_no,email,role_code';
const store = {
    roles: [],
    accounts: [],
    defects: [],
    inspections: [],
    tiredefects: [],
    notificationTypes: [],
    notifications: []
};

const pages = {
    inspections: {
        table: 'inspection_tbl',
        title: 'Inspections',
        description: 'Vehicle inspection records from inspection_tbl.',
        primaryKey: 'inspection_no',
        writable: true,
        columns: ['inspection_no', 'plate_no', 'inspection_date', 'vehicle_type', 'vehicle_model', 'inspector', 'date_inspected'],
        fields: [
            { key: 'inspection_no', label: 'Inspection number', type: 'number', primaryKey: true, generated: true },
            { key: 'plate_no', label: 'Plate number', type: 'text', plate: true },
            { key: 'inspection_date', label: 'Inspection date', type: 'date' },
            { key: 'vehicle_type', label: 'Vehicle type', type: 'text' },
            { key: 'vehicle_model', label: 'Vehicle model', type: 'text' },
            { key: 'inspector', label: 'Inspector', type: 'text', accountOwner: true },
            { key: 'date_inspected', label: 'Date inspected', type: 'text' }
        ]
    },
    tiredefects: {
        table: 'tiredefects_tbl',
        title: 'Tire Defects',
        description: 'Tire condition, defect, image, and resolution records.',
        primaryKey: 'id',
        writable: true,
        columns: ['id', 'plate_no', 'tire_position', 'tire_dot', 'manufacture_date', 'expiry_date', 'tire_age', 'validity', 'defect_code', 'resolved', 'resolved_at', 'image_data'],
        fields: [
            { key: 'id', label: 'Record ID (optional if generated)', type: 'number', primaryKey: true },
            { key: 'plate_no', label: 'Plate number', type: 'plates' },
            { key: 'tire_position', label: 'Tire position', type: 'positions' },
            { key: 'tire_dot', label: 'Tire DOT', type: 'text', dot: true },
            { key: 'manufacture_date', label: 'Manufacture date', type: 'text', derived: true },
            { key: 'expiry_date', label: 'Expiry date', type: 'text', derived: true },
            { key: 'tire_age', label: 'Tire age', type: 'text', derived: true },
            { key: 'validity', label: 'Validity', type: 'text', derived: true },
            { key: 'defect_code', label: 'Defect type', type: 'defect' },
            { key: 'resolved', label: 'Resolved', type: 'checkbox' },
            { key: 'image_data', label: 'Image', type: 'image', full: true }
        ]
    },
    defects: {
        table: 'defect_tbl',
        title: 'Defect Types',
        description: 'Reference list of tire defect types.',
        primaryKey: 'defect_code',
        writable: true,
        columns: ['defect_code', 'defect_type'],
        fields: [
            { key: 'defect_code', label: 'Defect code (optional if generated)', type: 'number', primaryKey: true },
            { key: 'defect_type', label: 'Defect type', type: 'text' }
        ]
    },
    notifications: {
        table: 'notification_tbl',
        title: 'Notifications',
        description: 'Notifications associated with your signed-in account.',
        primaryKey: 'notification_no',
        writable: false,
        columns: ['notification_no', 'notification_content', 'notification_type', 'account_no']
    },
    notificationTypes: {
        table: 'notification_type_tbl',
        title: 'Notification Types',
        description: 'Reference list of notification categories.',
        primaryKey: 'notification_type',
        writable: false,
        columns: ['notification_type', 'notification_desc']
    },
    account: {
        table: 'account_tbl',
        title: 'My Account',
        description: 'Your profile from account_tbl. Password data is never requested.',
        primaryKey: 'account_no',
        writable: false,
        columns: ['account_no', 'fname', 'mname', 'lname', 'mobile_no', 'email', 'role_code']
    },
    roles: {
        table: 'role_tbl',
        title: 'Roles',
        description: 'Reference list of account roles.',
        primaryKey: 'role_code',
        writable: false,
        columns: ['role_code', 'role_desc']
    }
};

const tirePositions = ['Front Left', 'Front Right', 'Rear Left', 'Rear Right', 'Spare'];
const tireLifeYears = 5;

const displayNames = {
    inspection_no: 'Inspection No.',
    plate_no: 'Plate No.',
    inspection_date: 'Inspection Date',
    vehicle_type: 'Vehicle Type',
    vehicle_model: 'Vehicle Model',
    inspector: 'Inspector',
    date_inspected: 'Date Inspected',
    id: 'ID',
    tire_position: 'Tire Position',
    tire_dot: 'Tire DOT',
    manufacture_date: 'Manufacture Date',
    expiry_date: 'Expiry Date',
    tire_age: 'Tire Age',
    validity: 'Validity',
    defect_code: 'Defect Code',
    resolved: 'Resolved',
    resolved_at: 'Resolved At',
    image_data: 'Image Data',
    defect_type: 'Defect Type',
    notification_no: 'Notification No.',
    notification_content: 'Notification',
    notification_type: 'Notification Type',
    notification_desc: 'Description',
    account_no: 'Account No.',
    fname: 'First Name',
    mname: 'Middle Name',
    lname: 'Last Name',
    mobile_no: 'Mobile No.',
    email: 'Email',
    role_code: 'Role Code',
    role_desc: 'Role'
};

let client;
let currentSession;
let currentAccount = null;
let activePage = 'dashboard';
let currentEdit = null;
let loadedUserId = null;
let passwordRecovery = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';

const authScreen = document.getElementById('authScreen');
const appShell = document.getElementById('appShell');
const authError = document.getElementById('authError');
const connectionBanner = document.getElementById('connectionBanner');
const recordModal = document.getElementById('recordModal');

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
}

function setBanner(message, type) {
    connectionBanner.textContent = message;
    connectionBanner.className = `connection-banner ${type}`;
    connectionBanner.hidden = !message;
}

function setAuthError(message) {
    authError.textContent = message;
    authError.hidden = !message;
}

function setAuthSuccess(message) {
    const element = document.getElementById('authSuccess');
    element.textContent = message;
    element.hidden = !message;
}

function showAuthForm(formId) {
    ['loginForm', 'resetRequestForm', 'updatePasswordForm'].forEach(id => {
        document.getElementById(id).hidden = id !== formId;
    });
    setAuthError('');
    setAuthSuccess('');
}

function tableError(error) {
    return error && error.message ? error.message : String(error || 'Unknown database error');
}

function resultOrThrow(result, tableName) {
    if (result.error) {
        throw new Error(`${tableName}: ${tableError(result.error)}`);
    }
    return result.data;
}

async function fetchRows(tableName, columns, orderBy) {
    let query = client.from(tableName).select(columns);
    if (orderBy) query = query.order(orderBy, { ascending: false });
    return resultOrThrow(await query, tableName) || [];
}

async function loadData() {
    if (!currentSession) return;
    setBanner('Loading live records…', 'success');

    const [
        roles,
        defects,
        inspections,
        tiredefects,
        notificationTypes,
        accountResult
    ] = await Promise.all([
        fetchRows('role_tbl', 'role_code,role_desc', 'role_code'),
        fetchRows('defect_tbl', 'defect_code,defect_type', 'defect_code'),
        fetchRows('inspection_tbl', 'inspection_no,plate_no,inspection_date,vehicle_type,vehicle_model,inspector,date_inspected', 'inspection_no'),
        fetchRows('tiredefects_tbl', 'id,plate_no,tire_position,tire_dot,manufacture_date,expiry_date,tire_age,validity,defect_code,image_data,resolved,resolved_at', 'id'),
        fetchRows('notification_type_tbl', 'notification_type,notification_desc', 'notification_type'),
        client.from('account_tbl')
            .select(accountColumns)
            .eq('email', currentSession.user.email)
            .maybeSingle()
    ]);

    currentAccount = resultOrThrow(accountResult, 'account_tbl');
    store.roles = roles;
    store.defects = defects;
    store.inspections = inspections;
    store.tiredefects = tiredefects;
    store.notificationTypes = notificationTypes;
    store.accounts = currentAccount ? [currentAccount] : [];

    if (currentAccount) {
        const notificationResult = await client.from('notification_tbl')
            .select('notification_no,notification_content,notification_type,account_no')
            .eq('account_no', currentAccount.account_no)
            .order('notification_no', { ascending: false });
        store.notifications = resultOrThrow(notificationResult, 'notification_tbl') || [];
    } else {
        store.notifications = [];
    }

    updateProfile();
    renderDashboard();
    if (activePage !== 'dashboard') renderRecords();

    if (!currentAccount) {
        setBanner('Signed in, but no account_tbl profile matched this email. Notifications are unavailable until an account profile exists.', 'error');
    } else {
        setBanner('Connected to Supabase. Data is loaded from the live database.', 'success');
    }
}

function accountOwnerName() {
    const name = currentAccount
        ? [currentAccount.fname, currentAccount.mname, currentAccount.lname].filter(Boolean).join(' ').trim()
        : '';
    return name || currentAccount?.email || currentSession?.user?.email || '';
}

function updateProfile() {
    const name = accountOwnerName() || 'Signed in';
    const role = currentAccount
        ? store.roles.find(item => String(item.role_code) === String(currentAccount.role_code))?.role_desc || `Role ${currentAccount.role_code ?? ''}`
        : 'No account profile';

    document.getElementById('profileName').textContent = name || currentSession?.user?.email || 'Signed in';
    document.getElementById('profileRole').textContent = role;
    document.getElementById('profileAvatar').textContent = (name || 'I').charAt(0).toUpperCase();
}

function renderDashboard() {
    document.getElementById('inspectionCount').textContent = store.inspections.length;
    document.getElementById('defectCount').textContent = store.tiredefects.length;
    document.getElementById('unresolvedCount').textContent = store.tiredefects.filter(item => item.resolved !== true).length;
    document.getElementById('notificationCount').textContent = store.notifications.length;

    const recentInspections = [...store.inspections].slice(0, 5);
    document.getElementById('recentInspections').innerHTML = recentInspections.length
        ? recentInspections.map(item => `<div class="list-row">
            <i class="fa-solid fa-car-side"></i>
            <div><strong>${escapeHTML(item.plate_no || 'No plate number')}</strong>
            <small>${escapeHTML(item.vehicle_type || 'Vehicle')} ${escapeHTML(item.vehicle_model || '')} · ${escapeHTML(item.date_inspected || item.inspection_date || '')}</small></div>
        </div>`).join('')
        : '<div class="empty-state">No inspection records found.</div>';

    const unresolved = store.tiredefects.filter(item => item.resolved !== true).slice(0, 5);
    document.getElementById('recentDefects').innerHTML = unresolved.length
        ? unresolved.map(item => `<div class="list-row">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <div><strong>${escapeHTML(item.plate_no || 'No plate number')} · ${escapeHTML(item.tire_position || 'Tire position not set')}</strong>
            <small>${escapeHTML(defectName(item.defect_code))} · ${escapeHTML(item.validity || 'Unresolved')}</small></div>
        </div>`).join('')
        : '<div class="empty-state">No unresolved tire defects.</div>';
}

function defectName(code) {
    if (code == null || code === '') return 'No defect type selected';
    const item = store.defects.find(defect => String(defect.defect_code) === String(code));
    return item ? item.defect_type || `Defect ${code}` : `Defect ${code}`;
}

function showPage(page) {
    activePage = page;
    document.querySelectorAll('#mainNav [data-page]').forEach(link => {
        link.classList.toggle('active', link.dataset.page === page);
    });

    const isDashboard = page === 'dashboard';
    document.getElementById('dashboardPage').classList.toggle('active', isDashboard);
    document.getElementById('recordsPage').classList.toggle('active', !isDashboard);
    if (!isDashboard) {
        document.getElementById('recordSearch').value = '';
        renderRecords();
    }
    window.scrollTo(0, 0);
}

function currentRows() {
    if (activePage === 'account') return currentAccount ? [currentAccount] : [];
    return store[activePage] || [];
}

function displayValue(page, key, value) {
    if (value == null || value === '') return '<span style="color:#aaa">—</span>';
    if (key === 'image_data') return escapeHTML(value) ? '<span class="pill">Image stored</span>' : '<span style="color:#aaa">—</span>';
    if (key === 'resolved') return value
        ? '<span class="pill">Resolved</span>'
        : '<span class="pill pending">Open</span>';
    if (key === 'defect_code' && page === 'tiredefects') return escapeHTML(defectName(value));
    if (key === 'role_code') {
        const role = store.roles.find(item => String(item.role_code) === String(value));
        return escapeHTML(role?.role_desc ? `${role.role_desc} (${value})` : value);
    }
    if (key === 'notification_type' && page === 'notifications') {
        const type = store.notificationTypes.find(item => String(item.notification_type) === String(value));
        return escapeHTML(type?.notification_desc ? `${type.notification_desc} (${value})` : value);
    }
    return escapeHTML(value);
}

function renderRecords() {
    const page = pages[activePage];
    if (!page) return;

    document.getElementById('recordsTitle').textContent = page.title;
    document.getElementById('recordsDescription').textContent = page.description;
    document.getElementById('addRecordButton').hidden = !page.writable;

    const search = document.getElementById('recordSearch').value.trim().toLowerCase();
    const rows = currentRows().filter(row =>
        !search || page.columns.some(column => String(row[column] ?? '').toLowerCase().includes(search))
    );
    const canEdit = page.writable;

    document.getElementById('recordsHead').innerHTML = `<tr>
        ${page.columns.map(column => `<th>${escapeHTML(displayNames[column] || column)}</th>`).join('')}
        ${canEdit ? '<th>ACTIONS</th>' : ''}
    </tr>`;
    document.getElementById('recordsBody').innerHTML = rows.map(row => `<tr>
        ${page.columns.map(column => `<td class="${['notification_content', 'image_data'].includes(column) ? 'wrap-cell' : ''}">${displayValue(activePage, column, row[column])}</td>`).join('')}
        ${canEdit ? `<td><div class="table-actions">
            <button type="button" class="icon-btn edit" title="Edit" aria-label="Edit" data-action="edit" data-id="${escapeHTML(row[page.primaryKey])}"><i class="fa-solid fa-pen"></i></button>
            <button type="button" class="icon-btn delete" title="Delete" aria-label="Delete" data-action="delete" data-id="${escapeHTML(row[page.primaryKey])}"><i class="fa-solid fa-trash"></i></button>
        </div></td>` : ''}
    </tr>`).join('');
    document.getElementById('recordsEmpty').hidden = rows.length > 0;
    document.getElementById('recordCount').textContent = `${rows.length} ${rows.length === 1 ? 'record' : 'records'}`;
}

function toDateInputValue(value) {
    const text = String(value ?? '').trim();
    const iso = text.match(/^(\d{4}-\d{2}-\d{2})/);
    return iso && isCompleteDate(iso[1]) ? iso[1] : '';
}

function formatDateTyping(value) {
    const digits = String(value ?? '').replace(/\D/g, '').slice(0, 8);
    let formatted = digits.slice(0, 4);
    if (digits.length > 4) formatted += `-${digits.slice(4, 6)}`;
    if (digits.length > 6) formatted += `-${digits.slice(6, 8)}`;
    return formatted;
}

function isCompleteDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function sanitizePlate(value) {
    return String(value ?? '').toUpperCase().replace(/[^A-Z0-9 ]/g, '');
}

function plateChoices(inspections, defects) {
    const plates = new Set();
    for (const row of [...(inspections || []), ...(defects || [])]) {
        const plate = sanitizePlate(row?.plate_no);
        if (plate) plates.add(plate);
    }
    return [...plates].sort();
}

function formatLocalDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function tireAgeLabel(from, to) {
    let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
    if (to.getDate() < from.getDate()) months -= 1;
    if (months < 0) months = 0;
    const years = Math.floor(months / 12);
    const remaining = months % 12;
    const yearText = `${years} ${years === 1 ? 'year' : 'years'}`;
    const monthText = `${remaining} ${remaining === 1 ? 'month' : 'months'}`;
    return `${yearText}, ${monthText}`;
}

function deriveTireFromDot(dot, today = new Date()) {
    const compact = String(dot ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const match = compact.match(/(\d{2})(\d{2})$/);
    if (!match) return null;
    const week = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (week < 1 || week > 53) return null;

    const manufacture = new Date(year, 0, 1 + (week - 1) * 7);
    manufacture.setHours(0, 0, 0, 0);
    const current = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (manufacture.getTime() - current.getTime() > 7 * 24 * 60 * 60 * 1000) return null;

    const expiry = new Date(manufacture.getFullYear() + tireLifeYears, manufacture.getMonth(), manufacture.getDate());
    return {
        manufacture_date: formatLocalDate(manufacture),
        expiry_date: formatLocalDate(expiry),
        tire_age: tireAgeLabel(manufacture, current),
        validity: current.getTime() >= expiry.getTime() ? 'Expired' : 'Valid'
    };
}

function dotStatus(dot) {
    if (!String(dot ?? '').trim()) return 'Last four digits are the week and year, such as 3521. Expiry is 5 years later.';
    if (deriveTireFromDot(dot)) return 'Manufacture date, expiry, age, and validity are filled from this DOT code.';
    if (/\d{4}$/.test(String(dot).toUpperCase().replace(/[^A-Z0-9]/g, ''))) return 'Those last four digits are not a valid manufacture week and year.';
    return 'Last four digits are the week and year, such as 3521. Expiry is 5 years later.';
}

function selectOptions(options, value) {
    const current = String(value ?? '');
    const list = [...options];
    if (current && !list.includes(current)) list.unshift(current);
    return list.map(option =>
        `<option value="${escapeHTML(option)}" ${option === current ? 'selected' : ''}>${escapeHTML(option)}</option>`
    ).join('');
}

function bindDateInputs(root) {
    root.querySelectorAll('.date-input').forEach(wrap => {
        const text = wrap.querySelector('input[type="text"]');
        const picker = wrap.querySelector('input[type="date"]');
        text.addEventListener('input', () => {
            const start = text.selectionStart ?? text.value.length;
            const digitsBefore = text.value.slice(0, start).replace(/\D/g, '').length;
            const formatted = formatDateTyping(text.value);
            text.value = formatted;
            let seen = 0;
            let pos = formatted.length;
            if (digitsBefore === 0) pos = 0;
            else {
                for (let index = 0; index < formatted.length; index += 1) {
                    if (/\d/.test(formatted[index])) seen += 1;
                    if (seen === digitsBefore) {
                        pos = index + 1;
                        break;
                    }
                }
            }
            text.setSelectionRange(pos, pos);
            if (isCompleteDate(formatted)) picker.value = formatted;
        });
        picker.addEventListener('input', () => {
            if (isCompleteDate(picker.value)) text.value = picker.value;
        });
    });
}

function applyDotDerivation(clearWhenIncomplete) {
    const dotInput = document.getElementById('field-tire_dot');
    if (!dotInput) return;
    const hint = document.getElementById('dotHint');
    if (hint) hint.textContent = dotStatus(dotInput.value);
    const derived = deriveTireFromDot(dotInput.value);
    for (const key of ['manufacture_date', 'expiry_date', 'tire_age', 'validity']) {
        const input = document.getElementById(`field-${key}`);
        if (!input) continue;
        if (derived) input.value = derived[key];
        else if (clearWhenIncomplete) input.value = '';
    }
}

function bindDotInput(root) {
    const input = root.querySelector('[data-dot]');
    if (!input) return;
    input.addEventListener('input', () => {
        const start = input.selectionStart ?? input.value.length;
        const cleaned = input.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '');
        if (input.value !== cleaned) {
            const removed = input.value.length - cleaned.length;
            input.value = cleaned;
            input.setSelectionRange(Math.max(0, start - removed), Math.max(0, start - removed));
        }
        applyDotDerivation(true);
    });
    applyDotDerivation(false);
}

function showStoredImage(value) {
    const preview = document.getElementById('imagePreview');
    const name = document.getElementById('imageFileName');
    const hidden = document.getElementById('field-image_data');
    if (!hidden) return;
    hidden.value = value || '';
    const source = String(value || '');
    if (source.startsWith('data:image/')) {
        preview.src = source;
        preview.hidden = false;
        if (name && !name.textContent) name.textContent = 'Image stored';
    } else {
        preview.removeAttribute('src');
        preview.hidden = true;
        if (name) name.textContent = source ? 'Image stored' : '';
    }
}

function readImageFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read that image.'));
        reader.onload = () => {
            const image = new Image();
            image.onerror = () => reject(new Error('Could not read that image.'));
            image.onload = () => {
                const largest = Math.max(image.width, image.height) || 1;
                const scale = Math.min(1, 1280 / largest);
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(image.width * scale));
                canvas.height = Math.max(1, Math.round(image.height * scale));
                canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.72));
            };
            image.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function bindImageUpload(existing) {
    const button = document.getElementById('submitImageButton');
    const fileInput = document.getElementById('imageFileInput');
    if (!button || !fileInput) return;
    if (existing?.image_data) showStoredImage(existing.image_data);
    button.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const name = document.getElementById('imageFileName');
        const errorBox = document.getElementById('recordError');
        try {
            const dataUrl = await readImageFile(file);
            showStoredImage(dataUrl);
            if (name) name.textContent = file.name;
            errorBox.hidden = true;
        } catch (error) {
            errorBox.textContent = tableError(error);
            errorBox.hidden = false;
        }
    });
}

function bindPlateInputs(root) {
    root.querySelectorAll('[data-plate]').forEach(input => {
        input.addEventListener('input', () => {
            const start = input.selectionStart ?? input.value.length;
            const cleaned = sanitizePlate(input.value);
            if (input.value === cleaned) return;
            const removed = input.value.length - cleaned.length;
            input.value = cleaned;
            const next = Math.max(0, start - removed);
            input.setSelectionRange(next, next);
        });
    });
}

function fieldMarkup(field, existing) {
    const value = existing ? existing[field.key] : '';
    const fieldId = `field-${field.key}`;
    if (field.type === 'checkbox') {
        return `<div class="form-field full">
            <label><input id="${fieldId}" name="${field.key}" type="checkbox" ${value ? 'checked' : ''}> ${escapeHTML(field.label)}</label>
        </div>`;
    }

    if (field.type === 'defect') {
        const options = store.defects.map(defect =>
            `<option value="${escapeHTML(defect.defect_code)}" ${String(value ?? '') === String(defect.defect_code) ? 'selected' : ''}>${escapeHTML(defect.defect_type || `Defect ${defect.defect_code}`)} (#${escapeHTML(defect.defect_code)})</option>`
        ).join('');
        return `<div class="form-field">
            <label for="${fieldId}">${escapeHTML(field.label)}</label>
            <select id="${fieldId}" name="${field.key}">
                <option value="">Not specified</option>${options}
            </select>
        </div>`;
    }

    let control;
    if (field.type === 'textarea') {
        control = `<textarea id="${fieldId}" name="${field.key}">${escapeHTML(value)}</textarea>`;
    } else if (field.type === 'plates') {
        const selected = sanitizePlate(value);
        control = `<select id="${fieldId}" name="${field.key}">
            <option value="">Select plate number</option>
            ${selectOptions(plateChoices(store.inspections, store.tiredefects), selected)}
        </select>
        <small class="field-hint">Plates come from inspection records.</small>`;
    } else if (field.type === 'positions') {
        control = `<select id="${fieldId}" name="${field.key}">
            <option value="">Select tire position</option>
            ${selectOptions(tirePositions, value)}
        </select>`;
    } else if (field.type === 'image') {
        control = `<div class="image-upload">
            <button class="btn btn-yellow" id="submitImageButton" type="button">Submit image</button>
            <input id="imageFileInput" type="file" accept="image/*" hidden>
            <span class="image-file-name" id="imageFileName"></span>
            <input id="${fieldId}" name="${field.key}" type="hidden" value="">
            <img id="imagePreview" class="image-preview" alt="Selected tire image" hidden>
        </div>`;
    } else if (field.type === 'date') {
        const dateValue = escapeHTML(toDateInputValue(value));
        control = `<div class="date-input">
            <input id="${fieldId}" name="${field.key}" type="text" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="yyyy-mm-dd" value="${dateValue}">
            <i class="fa-regular fa-calendar" aria-hidden="true"></i>
            <input class="date-picker-native" type="date" tabindex="-1" aria-label="Choose ${escapeHTML(field.label)}" value="${dateValue}">
        </div>`;
    } else if (field.plate) {
        control = `<input id="${fieldId}" name="${field.key}" type="text" data-plate="true" autocomplete="off" spellcheck="false" value="${escapeHTML(sanitizePlate(value))}" placeholder="ABC 1234">`;
    } else if (field.dot) {
        control = `<input id="${fieldId}" name="${field.key}" type="text" data-dot="true" autocomplete="off" spellcheck="false" value="${escapeHTML(value)}" placeholder="DOT code ending in WWYY">
            <small class="field-hint" id="dotHint"></small>`;
    } else if (field.derived) {
        control = `<input id="${fieldId}" name="${field.key}" type="text" value="${escapeHTML(value)}" readonly>`;
    } else {
        control = `<input id="${fieldId}" name="${field.key}" type="${field.type}" value="${escapeHTML(value)}" ${field.type === 'number' ? 'step="1"' : ''}>`;
    }
    return `<div class="form-field ${field.full ? 'full' : ''}">
        <label for="${fieldId}">${escapeHTML(field.label)}</label>${control}
    </div>`;
}

function openRecordModal(pageName, recordId) {
    const page = pages[pageName];
    if (!page || !page.writable) return;
    const existing = recordId == null
        ? null
        : currentRows().find(row => String(row[page.primaryKey]) === String(recordId));
    currentEdit = { pageName, recordId, existing };

    document.getElementById('recordModalTitle').textContent = existing ? `Edit ${page.title}` : `Add ${page.title}`;
    document.getElementById('recordError').hidden = true;
    document.getElementById('recordFields').innerHTML = page.fields
        .filter(field => {
            if (existing && field.primaryKey) return false;
            if (!existing && (field.generated || field.accountOwner)) return false;
            return true;
        })
        .map(field => fieldMarkup(field, existing))
        .join('');
    const recordFields = document.getElementById('recordFields');
    bindPlateInputs(recordFields);
    bindDateInputs(recordFields);
    bindDotInput(recordFields);
    bindImageUpload(existing);
    recordModal.classList.add('show');
    const firstInput = document.querySelector('#recordFields input, #recordFields select, #recordFields textarea');
    if (firstInput) firstInput.focus();
}

function closeRecordModal() {
    recordModal.classList.remove('show');
    currentEdit = null;
}

function readForm(page, existing) {
    const payload = {};
    for (const field of page.fields) {
        const input = document.getElementById(`field-${field.key}`);
        if (!input) {
            if (!existing && field.accountOwner) payload[field.key] = accountOwnerName() || null;
            continue;
        }
        if (field.type === 'checkbox') {
            payload[field.key] = input.checked;
            continue;
        }
        const value = input.value.trim();
        if (field.primaryKey && !value) continue;
        if (value === '') {
            payload[field.key] = null;
        } else if (field.type === 'number' || field.type === 'defect') {
            payload[field.key] = Number(value);
        } else if (field.plate) {
            const plate = sanitizePlate(value);
            payload[field.key] = plate || null;
        } else if (field.type === 'date') {
            if (!isCompleteDate(value)) {
                throw new Error(`${field.label} must be a real date in yyyy-mm-dd format.`);
            }
            payload[field.key] = value;
        } else {
            payload[field.key] = value;
        }
    }

    if (page === pages.tiredefects) {
        const dot = payload.tire_dot;
        if (dot) {
            const derived = deriveTireFromDot(dot);
            if (!derived) throw new Error('DOT code must end with a manufacture week and year, such as 3521 for week 35 of 2021.');
            Object.assign(payload, derived);
        } else {
            payload.manufacture_date = null;
            payload.expiry_date = null;
            payload.tire_age = null;
            payload.validity = null;
        }
        const resolved = payload.resolved === true;
        payload.resolved_at = resolved
            ? existing?.resolved_at || new Date().toISOString()
            : null;
    }
    return payload;
}

async function saveCurrentRecord(event) {
    event.preventDefault();
    if (!currentEdit) return;

    const { pageName, recordId, existing } = currentEdit;
    const page = pages[pageName];
    const button = document.getElementById('saveRecordButton');
    const errorBox = document.getElementById('recordError');
    button.disabled = true;
    button.textContent = 'Saving…';
    errorBox.hidden = true;

    try {
        const payload = readForm(page, existing);
        let query;
        if (existing) {
            query = client.from(page.table).update(payload).eq(page.primaryKey, recordId).select(page.primaryKey).maybeSingle();
        } else {
            query = client.from(page.table).insert(payload).select(page.primaryKey).maybeSingle();
        }
        const result = await query;
        if (result.error) throw new Error(tableError(result.error));
        if (!result.data) throw new Error('No row was returned. Check the table permissions and primary-key defaults.');
        closeRecordModal();
        await loadData();
    } catch (error) {
        errorBox.textContent = `Could not save this record: ${tableError(error)}`;
        errorBox.hidden = false;
    } finally {
        button.disabled = false;
        button.textContent = 'Save record';
    }
}

async function deleteRecord(pageName, recordId) {
    const page = pages[pageName];
    if (!page?.writable || !window.confirm(`Delete this ${page.title.toLowerCase()} record?`)) return;
    try {
        const result = await client.from(page.table).delete().eq(page.primaryKey, recordId).select(page.primaryKey).maybeSingle();
        if (result.error) throw new Error(tableError(result.error));
        if (!result.data) throw new Error('No row was deleted. Check table permissions or related records.');
        await loadData();
    } catch (error) {
        setBanner(`Could not delete the record: ${tableError(error)}`, 'error');
    }
}

function resetStore() {
    for (const key of Object.keys(store)) store[key] = [];
    currentAccount = null;
    renderDashboard();
    updateProfile();
}

async function activateSession(session) {
    if (!session || passwordRecovery) return;
    if (loadedUserId === session.user.id && !appShell.hidden) return;
    loadedUserId = session.user.id;
    currentSession = session;
    authScreen.hidden = true;
    appShell.hidden = false;
    resetStore();
    setBanner('Loading live records…', 'success');
    try {
        await loadData();
    } catch (error) {
        setBanner(`Could not load live data: ${tableError(error)}. Check the Supabase table names, grants, and RLS policies.`, 'error');
    }
}

function deactivateSession() {
    currentSession = null;
    loadedUserId = null;
    passwordRecovery = false;
    appShell.hidden = true;
    authScreen.hidden = false;
    showAuthForm('loginForm');
    setAuthError('');
    resetStore();
}

document.getElementById('loginForm').addEventListener('submit', async event => {
    event.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    const button = document.getElementById('loginButton');
    button.disabled = true;
    button.textContent = 'Signing in…';
    try {
        const { error } = await client.auth.signInWithPassword({
            email: document.getElementById('loginEmail').value.trim(),
            password: document.getElementById('loginPassword').value
        });
        if (error) throw error;
    } catch (error) {
        setAuthError(`Sign-in failed: ${tableError(error)}`);
    } finally {
        button.disabled = false;
        button.textContent = 'Sign in securely';
    }
});

document.getElementById('forgotPasswordButton').addEventListener('click', () => {
    document.getElementById('resetEmail').value = document.getElementById('loginEmail').value.trim();
    showAuthForm('resetRequestForm');
});

document.getElementById('backToLoginButton').addEventListener('click', () => showAuthForm('loginForm'));

document.getElementById('resetRequestForm').addEventListener('submit', async event => {
    event.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    if (window.location.protocol === 'file:') {
        setAuthError('Password recovery requires the app to run from localhost or HTTPS. Open it through your web server and try again.');
        return;
    }

    const button = document.getElementById('sendResetButton');
    button.disabled = true;
    button.textContent = 'Sending…';
    try {
        const redirectTo = `${window.location.origin}${window.location.pathname}`;
        const { error } = await client.auth.resetPasswordForEmail(
            document.getElementById('resetEmail').value.trim(),
            { redirectTo }
        );
        if (error) throw error;
        setAuthSuccess('If this email has a Supabase Auth account, a recovery link will arrive shortly.');
    } catch (error) {
        setAuthError(`Could not send the recovery email: ${tableError(error)}`);
    } finally {
        button.disabled = false;
        button.textContent = 'Send recovery link';
    }
});

document.getElementById('updatePasswordForm').addEventListener('submit', async event => {
    event.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    const password = document.getElementById('newPassword').value;
    const confirmation = document.getElementById('confirmPassword').value;
    if (password !== confirmation) {
        setAuthError('The new passwords do not match.');
        return;
    }

    const button = document.getElementById('updatePasswordButton');
    button.disabled = true;
    button.textContent = 'Updating…';
    try {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        passwordRecovery = false;
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
        window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
        const { data, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw sessionError;
        if (data.session) {
            await activateSession(data.session);
        } else {
            showAuthForm('loginForm');
            setAuthSuccess('Password updated. Sign in with your new password.');
        }
    } catch (error) {
        setAuthError(`Could not update the password: ${tableError(error)}`);
    } finally {
        button.disabled = false;
        button.textContent = 'Update password';
    }
});

document.getElementById('signOutButton').addEventListener('click', async () => {
    const { error } = await client.auth.signOut();
    if (error) setBanner(`Sign out failed: ${tableError(error)}`, 'error');
});

document.getElementById('mainNav').addEventListener('click', event => {
    const link = event.target.closest('[data-page]');
    if (!link) return;
    event.preventDefault();
    showPage(link.dataset.page);
});

document.querySelectorAll('[data-open-page]').forEach(button => {
    button.addEventListener('click', () => showPage(button.dataset.openPage));
});

document.getElementById('notificationShortcut').addEventListener('click', () => showPage('notifications'));
document.getElementById('recordSearch').addEventListener('input', renderRecords);
document.getElementById('addRecordButton').addEventListener('click', () => openRecordModal(activePage));
document.getElementById('recordsBody').addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    if (button.dataset.action === 'edit') openRecordModal(activePage, button.dataset.id);
    if (button.dataset.action === 'delete') deleteRecord(activePage, button.dataset.id);
});
document.getElementById('recordForm').addEventListener('submit', saveCurrentRecord);
document.getElementById('closeRecordModal').addEventListener('click', closeRecordModal);
document.getElementById('cancelRecord').addEventListener('click', closeRecordModal);
recordModal.addEventListener('click', event => {
    if (event.target === recordModal) closeRecordModal();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeRecordModal();
});

function initializeSupabase() {
    const config = window.INTIRE_SUPABASE_CONFIG;
    if (!window.supabase?.createClient || !config?.url || !config?.publishableKey) {
        setAuthError('Supabase client configuration is missing. Check supabase-config.js and your network connection.');
        document.getElementById('loginButton').disabled = true;
        return;
    }
    if (config.publishableKey.startsWith('sb_secret_') || config.publishableKey.includes('service_role')) {
        setAuthError('A secret/service-role key is not allowed in browser code. Configure a publishable key instead.');
        document.getElementById('loginButton').disabled = true;
        return;
    }

    client = window.supabase.createClient(config.url, config.publishableKey);
    client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY' && session) {
            passwordRecovery = true;
            currentSession = session;
            authScreen.hidden = false;
            appShell.hidden = true;
            showAuthForm('updatePasswordForm');
        } else if (event === 'SIGNED_OUT' || !session) {
            deactivateSession();
        } else if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
            window.setTimeout(() => activateSession(session), 0);
        }
    });

    client.auth.getSession().then(({ data, error }) => {
        if (error) throw error;
        if (passwordRecovery) {
            currentSession = data.session;
            authScreen.hidden = false;
            appShell.hidden = true;
            showAuthForm('updatePasswordForm');
        } else if (data.session) {
            activateSession(data.session);
        }
    }).catch(error => {
        setAuthError(`Could not initialize Supabase Auth: ${tableError(error)}`);
    });
}

initializeSupabase();
