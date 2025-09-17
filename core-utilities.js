<script>
// ===========================================
// GLOBAL VARIABLES
// ===========================================

let currentSession = null;
let currentImageData = null;
let currentEditImageData = null;
let dashboardCharts = {}; // เก็บ Chart instances

// Enhanced Records Management Variables
let currentRecordsData = [];
let filteredRecordsData = [];
let currentPage = 1;
let recordsPerPage = 20;
let currentSearchTerm = '';
let currentStatusFilter = '';

// ===========================================
// INITIALIZATION
// ===========================================

$(document).ready(function() {
    // เรียงลำดับการ initialize ใหม่
    console.log('Initializing V5 KeabBAAN SCH System...');
    
    // 1. โหลดข้อมูล location ก่อน
    initializeLocationDropdowns();
    
    // 2. ตรวจสอบ session ที่มีอยู่
    checkExistingSession(); // เปลี่ยนจาก checkAdminSession()
    
    // 3. โหลดการตั้งค่าเริ่มต้น
    loadInitialConfig();
    
    // 4. อัพเดทเวลาปัจจุบัน
    updateCurrentTime();
    setInterval(updateCurrentTime, 1000);
    
    // 5. อัพเดทสถานะปุ่มทั้งหมด
    updateAllButtonStates();
    
    // 6. ถ้ามี session ให้แสดงหน้า admin
    if (currentSession) {
        showAdminSection();
    }
    
    // 7. ผูกฟังก์ชันกับ form submissions
    $('#reportForm').on('submit', handleReportSubmit);
    $('#adminLoginForm').on('submit', handleAdminLogin);
    $('#editForm').on('submit', handleEditSubmit);
    $('#addUserForm').on('submit', handleAddUser);
    $('#configForm').on('submit', handleConfigSubmit);
    
    // 8. ตั้งค่า date range เริ่มต้นสำหรับรายงาน
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    $('#reportDateFrom').val(lastMonth.toISOString().split('T')[0]);
    $('#reportDateTo').val(today.toISOString().split('T')[0]);
    
    // 9. ตั้งค่า event listeners เพิ่มเติม
    setupEventListeners();
    
    // 10. เรียกใช้ฟังก์ชันเพิ่มเติม
    setTimeout(() => {
        restoreFormData();
    }, 1000);
    
    // 11. ตั้งค่าเริ่มต้นสำหรับ config tabs
    setTimeout(() => {
        if (currentSession) {
            // ถ้ามี session และอยู่ในโหมด admin
            $('#configTabLocations').addClass('active border-indigo-500 text-indigo-600');
            $('#locationsConfigTab').removeClass('hidden');
        }
    }, 1500);
    
    console.log('V5 KeabBAAN SCH System initialized successfully');
});

// ===========================================
// TAB MANAGEMENT - ใหม่
// ===========================================

function switchTab(tabName) {
    // Hide all tabs
    $('.tab-content').addClass('hidden');
    $('.nav-tab').removeClass('active');
    
    // Show selected tab
    $(`#${tabName}Tab`).removeClass('hidden');
    $(`#tab${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).addClass('active');
    
    // Load data based on tab
    switch(tabName) {
        case 'records':
            loadAdminData();
            break;
        case 'dashboard':
            loadDashboardData();
            break;
        case 'users':
            loadUsersData();
            break;
        case 'config':
            // เพิ่มบรรทัดนี้ - โหลดข้อมูล locations ทันทีเมื่อเปิดแท็บ config
            loadLocationsData();
            loadSystemConfig();
            break;
    }
}

// ===========================================
// ENHANCED RECORDS MANAGEMENT - ใหม่
// ===========================================

function loadAdminData() {
    if (!currentSession) {
        showPublicSection();
        return;
    }
    
    console.log('Loading admin data for session:', currentSession.sessionId);
    
    // แสดง loading states
    showRecordsLoading();
    showStatsLoading();
    showSearchLoading();
    
    // เพิ่ม delay เล็กน้อยเพื่อให้เห็น loading effect
    setTimeout(() => {
        google.script.run
            .withSuccessHandler(handleAdminDataSuccess)
            .withFailureHandler(handleAdminDataError)
            .getAllRecords(currentSession.sessionId);
    }, 500);
}

function showRecordsLoading() {
    const container = $('#recordsContainer');
    container.html(`
        <div class="space-y-4">
            <!-- Loading Header -->
            <div class="text-center py-6">
                <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                <p class="text-gray-600 font-medium">กำลังโหลดข้อมูลงาน...</p>
                <p class="text-sm text-gray-500 mt-2">กรุณารอสักครู่</p>
            </div>
            
            <!-- Loading Cards -->
            ${Array(recordsPerPage).fill().map((_, index) => `
                <div class="bg-white rounded-lg p-6 border border-gray-200 animate-pulse">
                    <div class="flex items-start justify-between mb-4">
                        <div class="flex-1">
                            <div class="flex items-center gap-3 mb-2">
                                <div class="loading-skeleton h-6 w-24"></div>
                                <div class="loading-skeleton h-5 w-16 rounded-full"></div>
                            </div>
                            <div class="loading-skeleton h-4 w-48 mb-1"></div>
                            <div class="loading-skeleton h-4 w-36"></div>
                        </div>
                        <div class="text-right">
                            <div class="loading-skeleton h-6 w-20 rounded-full mb-2"></div>
                            <div class="loading-skeleton h-3 w-16"></div>
                        </div>
                    </div>
                    
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                            <div class="loading-skeleton h-3 w-16 mb-1"></div>
                            <div class="loading-skeleton h-4 w-20"></div>
                        </div>
                        <div>
                            <div class="loading-skeleton h-3 w-20 mb-1"></div>
                            <div class="loading-skeleton h-4 w-24"></div>
                        </div>
                        <div>
                            <div class="loading-skeleton h-3 w-24 mb-1"></div>
                            <div class="loading-skeleton h-4 w-16"></div>
                        </div>
                        <div>
                            <div class="loading-skeleton h-3 w-18 mb-1"></div>
                            <div class="loading-skeleton h-4 w-20"></div>
                        </div>
                    </div>
                    
                    <div class="loading-skeleton h-4 w-full mb-2"></div>
                    <div class="loading-skeleton h-4 w-3/4 mb-4"></div>
                    
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-2">
                            <div class="loading-skeleton h-4 w-4 rounded-full"></div>
                            <div class="loading-skeleton h-4 w-4 rounded-full"></div>
                            <div class="loading-skeleton h-4 w-4 rounded-full"></div>
                        </div>
                        <div class="flex space-x-2">
                            <div class="loading-skeleton h-8 w-16 rounded"></div>
                            <div class="loading-skeleton h-8 w-20 rounded"></div>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `);
    
    // ซ่อน pagination ขณะโหลด
    $('#paginationContainer').hide();
}

// ฟังก์ชันแสดง loading ใน stats cards
function showStatsLoading() {
    const statsCards = ['#waitingCount', '#onsiteCount', '#completedCount', '#totalCount'];
    
    statsCards.forEach(selector => {
        $(selector).html('<div class="animate-pulse bg-gray-200 h-8 w-16 rounded"></div>');
    });
}

// ฟังก์ชันแสดง loading ใน search/filter section
function showSearchLoading() {
    $('#searchBox').prop('disabled', true).addClass('opacity-50');
    $('#statusFilter').prop('disabled', true).addClass('opacity-50');
    $('button[onclick="loadAdminData()"]').prop('disabled', true).html(`
        <i class="fas fa-spinner fa-spin mr-2"></i>กำลังโหลด...
    `);
}

// ฟังก์ชันซ่อน loading ใน search/filter section
function hideSearchLoading() {
    $('#searchBox').prop('disabled', false).removeClass('opacity-50');
    $('#statusFilter').prop('disabled', false).removeClass('opacity-50');
    $('button[onclick="loadAdminData()"]').prop('disabled', false).html(`
        <i class="fas fa-sync-alt mr-2"></i>รีเฟรช
    `);
}

function handleAdminDataSuccess(result) {
    // ซ่อน search loading
    hideSearchLoading();
    
    console.log('Admin data response:', result);
    
    if (result === null || result === undefined) {
        console.error('Received null/undefined response from server');
        showAlert('error', 'เกิดข้อผิดพลาด', 'ไม่ได้รับข้อมูลจากเซิร์ฟเวอร์');
        showErrorState();
        return;
    }
    
    if (typeof result !== 'object') {
        console.error('Invalid response type:', typeof result, result);
        showAlert('error', 'เกิดข้อผิดพลาด', 'ได้รับข้อมูลที่ไม่ถูกต้องจากเซิร์ฟเวอร์');
        showErrorState();
        return;
    }
    
    if (!result.hasOwnProperty('success')) {
        console.error('Response missing success property:', result);
        showAlert('error', 'เกิดข้อผิดพลาด', 'รูปแบบข้อมูลจากเซิร์ฟเวอร์ไม่ถูกต้อง');
        showErrorState();
        return;
    }
    
    if (result.success) {
        console.log('Admin data loaded successfully');
        
        // แสดง success animation
        showSuccessState();
        
        if (result.data && Array.isArray(result.data)) {
            currentRecordsData = result.data;
            
            // เพิ่ม delay เพื่อให้เห็น success state
            setTimeout(() => {
                applyFiltersAndPagination();
                updateAdminStats(result.data);
                setupSearchAndFilter();
            }, 800);
        } else {
            console.warn('No data array in response:', result);
            currentRecordsData = [];
            
            setTimeout(() => {
                applyFiltersAndPagination();
                updateAdminStats([]);
                setupSearchAndFilter();
            }, 800);
        }
    } else {
        console.error('Server returned error:', result.message);
        
        if (result.message && result.message.toLowerCase().includes('session')) {
            console.log('Session expired, logging out');
            currentSession = null;
            localStorage.removeItem('adminSession');
            showPublicSection();
            showAlert('warning', 'Session หมดอายุ', 'กรุณาเข้าสู่ระบบใหม่');
            dispatchCustomEvent('sessionExpired', { reason: 'timeout' });
        } else {
            showAlert('error', 'เกิดข้อผิดพลาด', result.message || 'ไม่สามารถดึงข้อมูลได้');
            showErrorState();
        }
    }
}

// ฟังก์ชันแสดง success state
function showSuccessState() {
    const container = $('#recordsContainer');
    container.html(`
        <div class="text-center py-12">
            <div class="mb-4">
                <div class="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                    <i class="fas fa-check text-green-600 text-2xl"></i>
                </div>
            </div>
            <h3 class="text-lg font-medium text-gray-800 mb-2">โหลดข้อมูลสำเร็จ</h3>
            <p class="text-gray-600">กำลังประมวลผลข้อมูล...</p>
        </div>
    `);
}

// ฟังก์ชันแสดง error state
function showErrorState() {
    const container = $('#recordsContainer');
    container.html(`
        <div class="text-center py-12">
            <div class="mb-4">
                <div class="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
                    <i class="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
                </div>
            </div>
            <h3 class="text-lg font-medium text-red-600 mb-2">เกิดข้อผิดพลาด</h3>
            <p class="text-gray-600 mb-4">ไม่สามารถโหลดข้อมูลได้</p>
            <button onclick="loadAdminData()" 
                    class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
                <i class="fas fa-retry mr-2"></i>ลองใหม่อีกครั้ง
            </button>
        </div>
    `);
    
    // รีเซ็ต stats เป็น 0
    $('#waitingCount').text('0');
    $('#onsiteCount').text('0');
    $('#completedCount').text('0');
    $('#totalCount').text('0');
}

// ฟังก์ชันแสดง loading ขณะเปลี่ยนหน้า
function showPaginationLoading() {
    const container = $('#recordsContainer');
    container.addClass('opacity-50 pointer-events-none');
    
    // เพิ่ม loading indicator เล็กๆ
    if (!$('#paginationLoader').length) {
        $('#paginationContainer').prepend(`
            <div id="paginationLoader" class="flex items-center justify-center py-2">
                <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600 mr-2"></div>
                <span class="text-sm text-gray-600">กำลังโหลด...</span>
            </div>
        `);
    }
}

// ฟังก์ชันซ่อน pagination loading
function hidePaginationLoading() {
    const container = $('#recordsContainer');
    container.removeClass('opacity-50 pointer-events-none');
    $('#paginationLoader').remove();
}

function handleAdminDataError(error) {
    hideLoading();
    console.error('Admin data request failed:', error);
    
    if (typeof error === 'string') {
        console.error('Error message:', error);
    } else if (error && typeof error === 'object') {
        console.error('Error object:', error);
        if (error.message) {
            console.error('Error message:', error.message);
        }
    }
    
    showAlert('error', 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
}

function setupSearchAndFilter() {
    // Setup search with debounce
    $('#searchBox').off('input').on('input', debounce(function() {
        currentSearchTerm = $(this).val().trim();
        currentPage = 1;
        applyFiltersAndPagination();
    }, 300));
    
    // Setup status filter
    $('#statusFilter').off('change').on('change', function() {
        currentStatusFilter = $(this).val();
        currentPage = 1;
        applyFiltersAndPagination();
    });
}

function applyFiltersAndPagination() {
    // Apply filters
    filteredRecordsData = currentRecordsData.filter(record => {
        let matchesSearch = true;
        let matchesStatus = true;
        
        // Search filter
        if (currentSearchTerm) {
            const searchFields = [
                record.id,
                record.subject,
                record.building,
                record.location,
                record.details,
                record.details_admin
            ].filter(field => field).join(' ').toLowerCase();
            
            matchesSearch = searchFields.includes(currentSearchTerm.toLowerCase());
        }
        
        // Status filter
        if (currentStatusFilter) {
            matchesStatus = record.status === currentStatusFilter;
        }
        
        return matchesSearch && matchesStatus;
    });
    
    // Sort by created_at desc
    filteredRecordsData.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    
    // Apply pagination
    const totalRecords = filteredRecordsData.length;
    const totalPages = Math.ceil(totalRecords / recordsPerPage);
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = Math.min(startIndex + recordsPerPage, totalRecords);
    const pageRecords = filteredRecordsData.slice(startIndex, endIndex);
    
    // Update display
    displayRecordsCards(pageRecords);
    updatePagination(totalRecords, totalPages);
    updateRecordsStats();
}

function displayRecordsCards(records) {
    const container = $('#recordsContainer');
    
    try {
        if (!records || !Array.isArray(records) || records.length === 0) {
            container.html(`
                <div class="text-center py-12">
                    <i class="fas fa-inbox text-6xl text-gray-300 mb-4"></i>
                    <h3 class="text-lg font-medium text-gray-600 mb-2">ไม่พบข้อมูล</h3>
                    <p class="text-gray-500">
                        ${currentSearchTerm || currentStatusFilter ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'ยังไม่มีการแจ้งปัญหา'}
                    </p>
                    ${currentSearchTerm || currentStatusFilter ? `
                        <button onclick="safeExecute(() => clearFilters())" 
                                class="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
                            <i class="fas fa-times mr-2"></i>ล้างตัวกรอง
                        </button>
                    ` : ''}
                </div>
            `);
            return;
        }
        
        const cardsHtml = records.map(record => createRecordCard(record)).join('');
        container.html(`<div class="space-y-4">${cardsHtml}</div>`);
        
    } catch (error) {
        console.error('Display records cards error:', error);
        container.html(`
            <div class="text-center py-12">
                <i class="fas fa-exclamation-triangle text-6xl text-red-300 mb-4"></i>
                <h3 class="text-lg font-medium text-red-600 mb-2">เกิดข้อผิดพลาด</h3>
                <p class="text-gray-500">ไม่สามารถแสดงข้อมูลได้ กรุณาลองใหม่อีกครั้ง</p>
                <button onclick="safeExecute(() => loadAdminData())" 
                        class="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
                    <i class="fas fa-sync-alt mr-2"></i>ลองใหม่
                </button>
            </div>
        `);
    }
}

// แก้ไข createRecordCard ให้ปลอดภัยขึ้น
function createRecordCard(record) {
    return safeExecute(() => {
        if (!record || typeof record !== 'object') {
            console.warn('Invalid record data:', record);
            return '<div class="bg-red-100 p-4 rounded-lg text-red-700">ข้อมูลไม่ถูกต้อง</div>';
        }
        
        const statusClass = getStatusClass(record.status);
        const statusIcon = getStatusIcon(record.status);
        const priorityClass = getPriorityClass(record.priority);
        
        // Highlight search terms - ปรับปรุงให้ปลอดภัย
        const highlightText = (text) => {
            try {
                if (!currentSearchTerm || !text) return escapeHtml(text);
                const regex = new RegExp(`(${escapeRegex(currentSearchTerm)})`, 'gi');
                return escapeHtml(text).replace(regex, '<span class="search-highlight">$1</span>');
            } catch (e) {
                console.warn('Highlight text error:', e);
                return escapeHtml(text);
            }
        };
        
        return `
            <div class="record-card bg-white rounded-lg p-6 cursor-pointer" onclick="safeExecute(() => showRecordDetail('${record.id}'))">
                <div class="flex items-start justify-between mb-4">
                    <div class="flex-1">
                        <div class="flex items-center gap-3 mb-2">
                            <h4 class="text-lg font-semibold text-gray-800">
                                รหัส: ${highlightText(record.id || '')}
                            </h4>
                            ${record.priority && record.priority !== 'ปกติ' ? `
                                <span class="priority-badge ${priorityClass}">
                                    <i class="fas fa-exclamation-triangle mr-1"></i>${escapeHtml(record.priority)}
                                </span>
                            ` : ''}
                        </div>
                        <p class="text-gray-700 font-medium mb-1">${highlightText(record.subject || '')}</p>
                        <p class="text-gray-600 text-sm">
                            <i class="fas fa-map-marker-alt mr-1"></i>
                            ${highlightText((record.building || '') + ' - ' + (record.location || ''))}
                        </p>
                    </div>
                    
                    <div class="text-right">
                        <span class="status-badge ${statusClass}">
                            ${statusIcon} ${escapeHtml(record.status || '')}
                        </span>
                        <div class="text-xs text-gray-500 mt-2">
                            ${formatDate(record.created_at)}
                        </div>
                    </div>
                </div>
                
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                    <div>
                        <span class="text-gray-500">เบอร์ติดต่อ:</span>
                        <div class="font-medium">${escapeHtml(record.tel || '-')}</div>
                    </div>
                    
                    <div>
                        <span class="text-gray-500">ผู้รับผิดชอบ:</span>
                        <div class="font-medium">${escapeHtml(record.assigned_to || 'ยังไม่กำหนด')}</div>
                    </div>
                    
                    <div>
                        <span class="text-gray-500">วันที่คาดว่าเสร็จ:</span>
                        <div class="font-medium ${record.date_admin ? 'text-blue-600' : 'text-gray-400'}">
                            ${escapeHtml(record.date_admin || 'ยังไม่กำหนด')}
                        </div>
                    </div>
                    
                    <div>
                        <span class="text-gray-500">สถานะการรับทราบ:</span>
                        <div class="font-medium ${record.accept_status ? 'text-green-600' : 'text-gray-400'}">
                            ${escapeHtml(record.accept_status || 'ยังไม่รับทราบ')}
                        </div>
                    </div>
                </div>
                
                ${record.details ? `
                    <div class="mb-4">
                        <span class="text-gray-500 text-sm">รายละเอียด:</span>
                        <p class="text-gray-700 mt-1 line-clamp-2">${highlightText(record.details)}</p>
                    </div>
                ` : ''}
                
                <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-2">
                        ${record.pic_before ? '<i class="fas fa-image text-blue-500" title="มีรูปภาพแรก"></i>' : ''}
                        ${record.pic_onsite ? '<i class="fas fa-image text-yellow-500" title="มีรูปภาพหน้างาน"></i>' : ''}
                        ${record.pic_after ? '<i class="fas fa-image text-green-500" title="มีรูปภาพเสร็จสิ้น"></i>' : ''}
                    </div>
                    
                    <div class="flex space-x-2">
                        <button onclick="event.stopPropagation(); safeExecute(() => showRecordDetail('${record.id}'))" 
                                class="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors">
                            <i class="fas fa-eye mr-1"></i>ดู
                        </button>
                        <button onclick="event.stopPropagation(); safeExecute(() => editRecord('${record.id}'))" 
                                class="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded transition-colors">
                            <i class="fas fa-edit mr-1"></i>แก้ไข
                        </button>
                    </div>
                </div>
            </div>
        `;
    }, () => '<div class="bg-red-100 p-4 rounded-lg text-red-700">เกิดข้อผิดพลาดในการแสดงข้อมูล</div>');
}

function updatePagination(totalRecords, totalPages) {
    const container = $('#paginationContainer');
    
    if (totalRecords === 0) {
        container.hide();
        return;
    }
    
    container.show();
    
    // Update records range
    const startIndex = (currentPage - 1) * recordsPerPage + 1;
    const endIndex = Math.min(currentPage * recordsPerPage, totalRecords);
    $('#recordsRange').text(`${startIndex}-${endIndex}`);
    $('#totalRecords').text(totalRecords);
    
    // Update page numbers
    const pageNumbers = $('#pageNumbers');
    pageNumbers.empty();
    
    // Previous button state
    $('#prevPageBtn').prop('disabled', currentPage === 1);
    $('#nextPageBtn').prop('disabled', currentPage === totalPages);
    
    // Page numbers logic
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);
    
    // Adjust if we're near the beginning or end
    if (endPage - startPage < 4) {
        if (startPage === 1) {
            endPage = Math.min(totalPages, startPage + 4);
        } else {
            startPage = Math.max(1, endPage - 4);
        }
    }
    
    // First page
    if (startPage > 1) {
        pageNumbers.append(`
            <button onclick="goToPage(1)" class="pagination-btn">1</button>
        `);
        if (startPage > 2) {
            pageNumbers.append('<span class="px-2 text-gray-500">...</span>');
        }
    }
    
    // Page numbers
    for (let i = startPage; i <= endPage; i++) {
        pageNumbers.append(`
            <button onclick="goToPage(${i})" 
                    class="pagination-btn ${i === currentPage ? 'active' : ''}">${i}</button>
        `);
    }
    
    // Last page
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            pageNumbers.append('<span class="px-2 text-gray-500">...</span>');
        }
        pageNumbers.append(`
            <button onclick="goToPage(${totalPages})" class="pagination-btn">${totalPages}</button>
        `);
    }
}

function changePage(direction) {
    const totalPages = Math.ceil(filteredRecordsData.length / recordsPerPage);
    const newPage = currentPage + direction;
    
    if (newPage >= 1 && newPage <= totalPages) {
        showPaginationLoading();
        
        setTimeout(() => {
            currentPage = newPage;
            applyFiltersAndPagination();
            hidePaginationLoading();
        }, 300);
    }
}

function goToPage(page) {
    if (page !== currentPage) {
        showPaginationLoading();
        
        setTimeout(() => {
            currentPage = page;
            applyFiltersAndPagination();
            hidePaginationLoading();
        }, 300);
    }
}

function clearFilters() {
    $('#searchBox').val('');
    $('#statusFilter').val('');
    currentSearchTerm = '';
    currentStatusFilter = '';
    currentPage = 1;
    applyFiltersAndPagination();
}

function updateRecordsStats() {
    const waiting = filteredRecordsData.filter(r => r.status === '🟠รอดำเนินการ').length;
    const onsite = filteredRecordsData.filter(r => r.status === '🔵สำรวจหน้างาน/แก้ไข').length;
    const completed = filteredRecordsData.filter(r => r.status === '🟢จบงาน').length;
    const total = filteredRecordsData.length;
    
    $('#waitingCount').text(waiting);
    $('#onsiteCount').text(onsite);
    $('#completedCount').text(completed);
    $('#totalCount').text(total);
}

function updateAdminStats(data) {
    try {
        console.log('Updating admin stats with JSON data:', data);
        
        if (!data || !Array.isArray(data)) {
            console.warn('Invalid data for stats:', data);
            $('#waitingCount').text('0');
            $('#onsiteCount').text('0');
            $('#completedCount').text('0');
            $('#totalCount').text('0');
            return;
        }
        
        const waiting = data.filter(r => r && r.status === '🟠รอดำเนินการ').length;
        const onsite = data.filter(r => r && r.status === '🔵สำรวจหน้างาน/แก้ไข').length;
        const completed = data.filter(r => r && r.status === '🟢จบงาน').length;
        const total = data.length;
        
        $('#waitingCount').text(waiting);
        $('#onsiteCount').text(onsite);
        $('#completedCount').text(completed);
        $('#totalCount').text(total);
        
        console.log('Stats updated:', { waiting, onsite, completed, total });
    } catch (error) {
        console.error('Stats update error:', error);
        $('#waitingCount').text('0');
        $('#onsiteCount').text('0');
        $('#completedCount').text('0');
        $('#totalCount').text('0');
    }
}

// ===========================================
// RECORD DETAIL MODAL - ใหม่
// ===========================================

function showRecordDetail(recordId) {
    const record = currentRecordsData.find(r => r.id === recordId);
    if (!record) {
        showAlert('error', 'ไม่พบข้อมูล');
        return;
    }
    
    // แสดง loading state
    $('#recordDetailContent').html(`
        <div class="modal-loading">
            <div class="spinner"></div>
        </div>
    `);
    
    $('#editFromDetailBtn').attr('onclick', `editRecord('${recordId}'); closeRecordDetailModal();`);
    $('#recordDetailModal').removeClass('hidden').addClass('flex');
    
    // ป้องกัน body scroll
    document.body.style.overflow = 'hidden';
    
    // แสดงข้อมูลจริงหลังจาก loading เล็กน้อย
    setTimeout(() => {
        const detailContent = createRecordDetailContent(record);
        $('#recordDetailContent').html(detailContent);
    }, 300);
}

function closeRecordDetailModal() {
    $('#recordDetailModal').addClass('hidden').removeClass('flex');
    document.body.style.overflow = ''; // คืนค่า body scroll
}

// เพิ่ม event listener สำหรับ ESC key
$(document).on('keydown', function(e) {
    if (e.key === 'Escape' && $('#recordDetailModal').hasClass('flex')) {
        closeRecordDetailModal();
    }
});

// เพิ่ม click outside to close
$('#recordDetailModal').on('click', function(e) {
    if (e.target === this) {
        closeRecordDetailModal();
    }
});
function editRecordFromDetail() {
    closeRecordDetailModal();
}

function createRecordDetailContent(record) {
    const statusClass = getStatusClass(record.status);
    const statusIcon = getStatusIcon(record.status);
    
    return `
        <div class="space-y-4">
            <!-- Quick Info Bar -->
            <div class="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg p-4 border border-indigo-100">
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                            <i class="fas fa-clipboard-list text-indigo-600 text-lg"></i>
                        </div>
                        <div>
                            <h4 class="text-lg font-bold text-gray-800">รหัสงาน: ${record.id}</h4>
                            <p class="text-sm text-gray-600">${formatDate(record.created_at)}</p>
                        </div>
                    </div>
                    <div class="status-info">
                        <span class="status-badge ${statusClass}">
                            ${statusIcon} ${record.status}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Basic Information -->
            <div class="detail-section">
                <h4><i class="fas fa-info-circle mr-2"></i>ข้อมูลพื้นฐาน</h4>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">ประเภทปัญหา</div>
                        <div class="info-value">${escapeHtml(record.subject || '-')}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">ระดับความสำคัญ</div>
                        <div class="info-value">
                            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPriorityClass(record.priority)}">
                                ${record.priority === 'สูง' || record.priority === 'ด่วน' ? '<i class="fas fa-exclamation-triangle mr-1"></i>' : ''}
                                ${escapeHtml(record.priority || 'ปกติ')}
                            </span>
                        </div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">เบอร์ติดต่อ</div>
                        <div class="info-value">
                            <a href="tel:${record.tel}" class="text-blue-600 hover:text-blue-800 transition-colors">
                                <i class="fas fa-phone mr-1"></i>${escapeHtml(record.tel || '-')}
                            </a>
                        </div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">ผู้รับผิดชอบ</div>
                        <div class="info-value">
                            <span class="inline-flex items-center">
                                <i class="fas fa-user-shield mr-1 text-indigo-600"></i>
                                ${escapeHtml(record.assigned_to || 'ยังไม่กำหนด')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Location Information -->
            <div class="detail-section">
                <h4><i class="fas fa-map-marker-alt mr-2"></i>ข้อมูลสถานที่</h4>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">อาคาร</div>
                        <div class="info-value">
                            <i class="fas fa-building mr-1 text-gray-500"></i>
                            ${escapeHtml(record.building || '-')}
                        </div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">สถานที่</div>
                        <div class="info-value">
                            <i class="fas fa-location-dot mr-1 text-gray-500"></i>
                            ${escapeHtml(record.location || '-')}
                        </div>
                    </div>
                </div>
                <div class="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
                    <div class="info-label">ที่อยู่เต็ม</div>
                    <div class="info-value text-blue-800 font-medium">
                        <i class="fas fa-map-pin mr-1"></i>
                        ${escapeHtml(record.building || '')} - ${escapeHtml(record.location || '')}
                    </div>
                </div>
            </div>

            <!-- Problem Details -->
            ${record.details ? `
                <div class="detail-section">
                    <h4><i class="fas fa-comment-alt mr-2"></i>รายละเอียดปัญหา</h4>
                    <div class="bg-orange-50 p-4 rounded-lg border-l-4 border-orange-400">
                        <div class="flex items-start gap-3">
                            <i class="fas fa-exclamation-circle text-orange-500 mt-1"></i>
                            <div>
                                <p class="text-gray-800 whitespace-pre-wrap leading-relaxed">${escapeHtml(record.details)}</p>
                            </div>
                        </div>
                    </div>
                </div>
            ` : ''}

            <!-- Timeline / Progress -->
            <div class="detail-section">
                <h4><i class="fas fa-clock mr-2"></i>ความคืบหน้างาน</h4>
                <div class="space-y-4">
                    <!-- แจ้งปัญหา -->
                    <div class="timeline-item active">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-3">
                                <div class="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                    <i class="fas fa-flag text-green-600 text-sm"></i>
                                </div>
                                <span class="font-medium text-gray-800">แจ้งปัญหา</span>
                            </div>
                            <div class="timeline-date text-green-600 font-medium">${formatDate(record.created_at)}</div>
                        </div>
                        <div class="timeline-content ml-11 text-gray-700">
                            ได้รับการแจ้งปัญหาเรียบร้อยแล้ว และส่งต่อให้ทีมงานดำเนินการ
                        </div>
                    </div>

                    <!-- สำรวจหน้างาน/กำลังดำเนินการ -->
                    ${record.status !== '🟠รอดำเนินการ' ? `
                        <div class="timeline-item active">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center gap-3">
                                    <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                        <i class="fas fa-tools text-blue-600 text-sm"></i>
                                    </div>
                                    <span class="font-medium text-gray-800">เริ่มดำเนินการ</span>
                                </div>
                                <div class="timeline-date text-blue-600 font-medium">${formatDate(record.updated_at || record.created_at)}</div>
                            </div>
                            <div class="timeline-content ml-11 text-gray-700">
                                ทีมงานได้เริ่มสำรวจหน้างานและดำเนินการแก้ไขปัญหา
                                ${record.assigned_to ? `<br>โดย: <span class="font-medium text-blue-700">${escapeHtml(record.assigned_to)}</span>` : ''}
                            </div>
                        </div>
                    ` : `
                        <div class="timeline-item">
                            <div class="flex items-center gap-3">
                                <div class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                                    <i class="fas fa-tools text-gray-400 text-sm"></i>
                                </div>
                                <span class="font-medium text-gray-400">รอดำเนินการ</span>
                            </div>
                            <div class="timeline-content ml-11 text-gray-500">
                                งานอยู่ในคิวรอการดำเนินการ
                            </div>
                        </div>
                    `}

                    <!-- เสร็จสิ้น -->
                    ${record.status === '🟢จบงาน' ? `
                        <div class="timeline-item active">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center gap-3">
                                    <div class="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                        <i class="fas fa-check-circle text-green-600 text-sm"></i>
                                    </div>
                                    <span class="font-medium text-gray-800">เสร็จสิ้น</span>
                                </div>
                                <div class="timeline-date text-green-600 font-medium">${formatDate(record.updated_at || record.created_at)}</div>
                            </div>
                            <div class="timeline-content ml-11 text-gray-700">
                                งานดำเนินการเสร็จสิ้นเรียบร้อยแล้ว
                                ${record.accept_status ? 
                                    ' และได้รับการรับทราบจากผู้แจ้งแล้ว' : 
                                    ' <span class="text-amber-600 font-medium">(รอการรับทราบ)</span>'
                                }
                            </div>
                        </div>
                    ` : `
                        <div class="timeline-item">
                            <div class="flex items-center gap-3">
                                <div class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                                    <i class="fas fa-check-circle text-gray-400 text-sm"></i>
                                </div>
                                <span class="font-medium text-gray-400">เสร็จสิ้น</span>
                            </div>
                        </div>
                    `}
                </div>
            </div>

            <!-- Admin Details -->
            ${record.details_admin || record.date_admin ? `
                <div class="detail-section">
                    <h4><i class="fas fa-user-shield mr-2"></i>รายละเอียดจากผู้ดูแล</h4>
                    
                    ${record.details_admin ? `
                        <div class="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-400 mb-4">
                            <div class="flex items-start gap-3">
                                <i class="fas fa-comment-dots text-blue-600 mt-1"></i>
                                <div class="flex-1">
                                    <div class="info-label mb-2">รายละเอียดการดำเนินงาน</div>
                                    <p class="text-gray-800 whitespace-pre-wrap leading-relaxed">${escapeHtml(record.details_admin)}</p>
                                </div>
                            </div>
                        </div>
                    ` : ''}
                    
                    ${record.date_admin ? `
                        <div class="info-item">
                            <div class="info-label">วันที่คาดว่าเสร็จ</div>
                            <div class="info-value text-blue-600 font-medium">
                                <i class="fas fa-calendar-alt mr-1"></i>${escapeHtml(record.date_admin)}
                            </div>
                        </div>
                    ` : ''}
                </div>
            ` : ''}

            <!-- Status Information -->
            <div class="detail-section">
                <h4><i class="fas fa-info mr-2"></i>ข้อมูลสถานะ</h4>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">สถานะปัจจุบัน</div>
                        <div class="info-value">
                            <span class="status-badge ${statusClass}">
                                ${statusIcon} ${record.status}
                            </span>
                        </div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">สถานะการรับทราบ</div>
                        <div class="info-value">
                            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${record.accept_status ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}">
                                <i class="fas ${record.accept_status ? 'fa-check-circle' : 'fa-clock'} mr-1"></i>
                                ${record.accept_status || 'ยังไม่รับทราบ'}
                            </span>
                        </div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">อัพเดทล่าสุด</div>
                        <div class="info-value">
                            <i class="fas fa-clock mr-1 text-gray-500"></i>
                            ${formatDate(record.updated_at || record.created_at)}
                        </div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">ระยะเวลาดำเนินการ</div>
                        <div class="info-value">
                            <i class="fas fa-stopwatch mr-1 text-gray-500"></i>
                            ${calculateDuration(record.created_at, record.updated_at)}
                        </div>
                    </div>
                </div>
            </div>

            <!-- Images Section - ปรับปรุงให้คลิกแล้วเปิด popup -->
            ${(record.pic_before || record.pic_onsite || record.pic_after) ? `
                <div class="detail-section">
                    <h4><i class="fas fa-images mr-2"></i>รูปภาพประกอบ</h4>
                    <div class="image-gallery">
                        ${record.pic_before ? `
                            <div class="image-item" onclick="event.stopPropagation(); openImageModal('${record.pic_before}', 'รูปภาพแรก - งาน ${record.id}')">
                                <img src="${record.pic_before}" alt="รูปภาพแรก" loading="lazy">
                                <div class="overlay">
                                    <i class="fas fa-search-plus"></i>
                                </div>
                                <p class="image-caption">
                                    <i class="fas fa-camera text-blue-500 mr-1"></i>รูปภาพแรก
                                    <br><span class="text-xs text-gray-400">${formatDate(record.created_at)}</span>
                                </p>
                            </div>
                        ` : ''}
                        
                        ${record.pic_onsite ? `
                            <div class="image-item" onclick="event.stopPropagation(); openImageModal('${record.pic_onsite}', 'รูปภาพหน้างาน - งาน ${record.id}')">
                                <img src="${record.pic_onsite}" alt="รูปภาพหน้างาน" loading="lazy">
                                <div class="overlay">
                                    <i class="fas fa-search-plus"></i>
                                </div>
                                <p class="image-caption">
                                    <i class="fas fa-tools text-yellow-500 mr-1"></i>รูปภาพหน้างาน
                                    <br><span class="text-xs text-gray-400">สำรวจหน้างาน</span>
                                </p>
                            </div>
                        ` : ''}
                        
                        ${record.pic_after ? `
                            <div class="image-item" onclick="event.stopPropagation(); openImageModal('${record.pic_after}', 'รูปภาพเสร็จสิ้น - งาน ${record.id}')">
                                <img src="${record.pic_after}" alt="รูปภาพเสร็จสิ้น" loading="lazy">
                                <div class="overlay">
                                    <i class="fas fa-search-plus"></i>
                                </div>
                                <p class="image-caption">
                                    <i class="fas fa-check-circle text-green-500 mr-1"></i>รูปภาพเสร็จสิ้น
                                    <br><span class="text-xs text-gray-400">${record.date_admin || 'งานเสร็จสิ้น'}</span>
                                </p>
                            </div>
                        ` : ''}
                    </div>
                    
                    <!-- เพิ่มปุ่มดูรูปภาพในแท็บใหม่ -->
                    <div class="mt-4 text-center">
                        <div class="flex flex-wrap justify-center gap-2">
                            ${record.pic_before ? `
                                <button onclick="event.stopPropagation(); openImageInNewTab('${record.pic_before}', 'รูปภาพแรก')" 
                                        class="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-1 rounded-full transition-colors">
                                    <i class="fas fa-external-link-alt mr-1"></i>เปิดรูปแรกในแท็บใหม่
                                </button>
                            ` : ''}
                            ${record.pic_onsite ? `
                                <button onclick="event.stopPropagation(); openImageInNewTab('${record.pic_onsite}', 'รูปภาพหน้างาน')" 
                                        class="text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-700 px-3 py-1 rounded-full transition-colors">
                                    <i class="fas fa-external-link-alt mr-1"></i>เปิดรูปหน้างานในแท็บใหม่
                                </button>
                            ` : ''}
                            ${record.pic_after ? `
                                <button onclick="event.stopPropagation(); openImageInNewTab('${record.pic_after}', 'รูปภาพเสร็จสิ้น')" 
                                        class="text-xs bg-green-100 hover:bg-green-200 text-green-700 px-3 py-1 rounded-full transition-colors">
                                    <i class="fas fa-external-link-alt mr-1"></i>เปิดรูปเสร็จสิ้นในแท็บใหม่
                                </button>
                            ` : ''}
                        </div>
                    </div>
                    
                    <!-- Image Gallery Stats -->
                    <div class="mt-4 p-3 bg-gray-50 rounded-lg">
                        <div class="flex items-center justify-center gap-4 text-sm text-gray-600">
                            <span class="flex items-center gap-1">
                                <i class="fas fa-images text-gray-400"></i>
                                ${[record.pic_before, record.pic_onsite, record.pic_after].filter(Boolean).length} รูปภาพ
                            </span>
                            <span class="flex items-center gap-1">
                                <i class="fas fa-mouse-pointer text-gray-400"></i>
                                คลิกเพื่อดูขนาดใหญ่
                            </span>
                        </div>
                    </div>
                </div>
            ` : `
                <div class="detail-section">
                    <h4><i class="fas fa-images mr-2"></i>รูปภาพประกอบ</h4>
                    <div class="text-center py-8">
                        <i class="fas fa-image text-4xl text-gray-300 mb-3"></i>
                        <p class="text-gray-500">ยังไม่มีรูปภาพประกอบ</p>
                    </div>
                </div>
            `}

            <!-- Additional Information -->
            ${record.tel ? `
                <div class="detail-section">
                    <h4><i class="fas fa-address-book mr-2"></i>ข้อมูลการติดต่อ</h4>
                    <div class="bg-green-50 p-4 rounded-lg border border-green-200">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm text-gray-600 mb-1">เบอร์โทรติดต่อ</p>
                                <p class="font-semibold text-gray-800">
                                    <a href="tel:${record.tel}" class="text-green-600 hover:text-green-700 transition-colors">
                                        <i class="fas fa-phone mr-2"></i>${escapeHtml(record.tel)}
                                    </a>
                                </p>
                            </div>
                            <div class="text-right">
                                <button onclick="copyToClipboard('${record.tel}')" 
                                        class="text-xs bg-green-100 hover:bg-green-200 text-green-700 px-3 py-1 rounded-full transition-colors">
                                    <i class="fas fa-copy mr-1"></i>คัดลอก
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ` : ''}

            <!-- Action Summary -->
            <div class="detail-section">
                <h4><i class="fas fa-list-check mr-2"></i>สรุปการดำเนินการ</h4>
                <div class="space-y-3">
                    <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span class="text-sm font-medium text-gray-700">วันที่แจ้งปัญหา:</span>
                        <span class="text-sm text-gray-800">${formatDate(record.created_at)}</span>
                    </div>
                    
                    ${record.updated_at && record.updated_at !== record.created_at ? `
                        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span class="text-sm font-medium text-gray-700">วันที่อัพเดทล่าสุด:</span>
                            <span class="text-sm text-gray-800">${formatDate(record.updated_at)}</span>
                        </div>
                    ` : ''}
                    
                    ${record.date_admin ? `
                        <div class="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                            <span class="text-sm font-medium text-blue-700">วันที่คาดว่าเสร็จ:</span>
                            <span class="text-sm text-blue-800 font-medium">${escapeHtml(record.date_admin)}</span>
                        </div>
                    ` : ''}
                    
                    <div class="flex items-center justify-between p-3 ${record.status === '🟢จบงาน' ? 'bg-green-50' : 'bg-yellow-50'} rounded-lg">
                        <span class="text-sm font-medium ${record.status === '🟢จบงาน' ? 'text-green-700' : 'text-yellow-700'}">สถานะปัจจุบัน:</span>
                        <span class="text-sm ${record.status === '🟢จบงาน' ? 'text-green-800' : 'text-yellow-800'} font-medium">${record.status}</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ===========================================
// UTILITY FUNCTIONS - เพิ่มเติม
// ===========================================

// เพิ่มฟังก์ชันสำหรับคัดลอกข้อความ
function copyToClipboard(text) {
    try {
        // ใช้ modern Clipboard API
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => {
                showAlert('success', 'คัดลอกสำเร็จ', `คัดลอก "${text}" ไปยังคลิปบอร์ดแล้ว`);
            }).catch(err => {
                console.error('Clipboard API failed:', err);
                fallbackCopyToClipboard(text);
            });
        } else {
            // fallback สำหรับเบราว์เซอร์เก่า
            fallbackCopyToClipboard(text);
        }
    } catch (error) {
        console.error('Copy to clipboard error:', error);
        fallbackCopyToClipboard(text);
    }
}

// ฟังก์ชัน fallback สำหรับคัดลอก
function fallbackCopyToClipboard(text) {
    try {
        // สร้าง textarea ชั่วคราว
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        
        textArea.focus();
        textArea.select();
        
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        
        if (successful) {
            showAlert('success', 'คัดลอกสำเร็จ', `คัดลอก "${text}" ไปยังคลิปบอร์ดแล้ว`);
        } else {
            showAlert('error', 'ไม่สามารถคัดลอกได้', 'กรุณาคัดลอกด้วยตนเอง: ' + text);
        }
    } catch (error) {
        console.error('Fallback copy failed:', error);
        showAlert('error', 'ไม่สามารถคัดลอกได้', 'กรุณาคัดลอกด้วยตนเอง: ' + text);
    }
}

function fallbackCopyTextToClipboard(text) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        document.execCommand('copy');
        showAlert('success', 'คัดลอกสำเร็จ', `คัดลอก "${text}" ไปยังคลิปบอร์ดแล้ว`);
    } catch (err) {
        showAlert('error', 'ไม่สามารถคัดลอกได้', 'กรุณาคัดลอกด้วยตนเอง: ' + text);
    }
    
    document.body.removeChild(textArea);
}

// ===========================================
// IMAGE UTILITIES
// ===========================================

// ฟังก์ชันตรวจสอบว่ารูปภาพโหลดได้หรือไม่
function checkImageExists(imageUrl) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = imageUrl;
    });
}

// ฟังก์ชันสำหรับ lazy load รูปภาพ
function lazyLoadImages() {
    const images = document.querySelectorAll('img[loading="lazy"]');
    
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    const placeholder = img.parentNode.querySelector('.image-loading-placeholder');
                    
                    img.onload = () => {
                        if (placeholder) {
                            placeholder.style.display = 'none';
                        }
                        img.style.opacity = '1';
                    };
                    
                    img.onerror = () => {
                        if (placeholder) {
                            placeholder.innerHTML = `
                                <div class="flex items-center justify-center h-full text-gray-400">
                                    <i class="fas fa-image-slash text-3xl"></i>
                                </div>
                            `;
                        }
                    };
                    
                    observer.unobserve(img);
                }
            });
        });
        
        images.forEach(img => imageObserver.observe(img));
    }
}

// เรียกใช้ lazy loading เมื่อเปิด modal
$(document).on('modalOpened', '#recordDetailModal', function() {
    setTimeout(lazyLoadImages, 100);
});

// เพิ่มฟังก์ชันคำนวณระยะเวลา
function calculateDuration(startDate, endDate) {
    try {
        const start = new Date(startDate);
        const end = endDate ? new Date(endDate) : new Date();
        
        const diffMs = end - start;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        
        if (diffDays > 0) {
            return `${diffDays} วัน ${diffHours} ชั่วโมง`;
        } else if (diffHours > 0) {
            return `${diffHours} ชั่วโมง`;
        } else {
            const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            return `${diffMinutes} นาที`;
        }
    } catch (error) {
        return 'ไม่ทราบ';
    }
}

// ปรับปรุงฟังก์ชัน openImageModal - แก้ไขใหม่
function openImageModal(imageUrl, title) {
    // สร้าง custom image modal แทน SweetAlert2
    const modalHtml = `
        <div id="customImageModal" class="image-modal-overlay">
            <div class="image-modal-content">
                <div class="image-modal-header">
                    <h3 class="image-modal-title">${escapeHtml(title)}</h3>
                    <button class="image-modal-close" onclick="closeImageModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="text-center">
                    <img src="${imageUrl}" alt="${escapeHtml(title)}" loading="lazy">
                </div>
            </div>
        </div>
    `;
    
    // เพิ่ม modal ไปที่ body
    $('body').append(modalHtml);
    
    // ป้องกัน scroll ของ background
    $('body').addClass('image-modal-open');
    
    // เพิ่ม event listeners
    $('#customImageModal').on('click', function(e) {
        if (e.target === this) {
            closeImageModal();
        }
    });
    
    // เพิ่ม keyboard support
    $(document).on('keydown.imageModal', function(e) {
        if (e.key === 'Escape') {
            closeImageModal();
        }
    });
    
    // เพิ่ม animation
    setTimeout(() => {
        $('#customImageModal .image-modal-content').css({
            'transform': 'scale(1)',
            'opacity': '1'
        });
    }, 10);
}

// เพิ่มฟังก์ชัน closeImageModal ใหม่
function closeImageModal() {
    const modal = $('#customImageModal');
    if (modal.length > 0) {
        // Animation ออก
        modal.find('.image-modal-content').css({
            'transform': 'scale(0.9)',
            'opacity': '0'
        });
        
        setTimeout(() => {
            modal.remove();
            $('body').removeClass('image-modal-open');
            $(document).off('keydown.imageModal');
        }, 300);
    }
}

// ฟังก์ชันจัดการเมื่อรูปภาพโหลดสำเร็จ
function handleImageLoad() {
    const imageLoading = document.getElementById('imageLoading');
    const modalImage = document.getElementById('modalImage');
    
    if (imageLoading) {
        imageLoading.style.display = 'none';
    }
    if (modalImage) {
        modalImage.style.display = 'block';
        modalImage.style.animation = 'fadeIn 0.3s ease-in-out';
    }
}

// ฟังก์ชันจัดการเมื่อรูปภาพโหลดไม่สำเร็จ
function handleImageError() {
    const imageLoading = document.getElementById('imageLoading');
    
    if (imageLoading) {
        imageLoading.innerHTML = `
            <div class="text-center">
                <i class="fas fa-exclamation-triangle text-red-500 text-4xl mb-4"></i>
                <p class="text-red-600 font-medium">ไม่สามารถโหลดรูปภาพได้</p>
                <p class="text-gray-500 text-sm mt-2">กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต</p>
            </div>
        `;
    }
}

// เพิ่มฟังก์ชันสำหรับเปิดรูปภาพในแท็บใหม่
function openImageInNewTab(imageUrl, title) {
    try {
        // เปิดรูปภาพในแท็บใหม่
        const newWindow = window.open(imageUrl, '_blank');
        
        // เช็คว่าเปิดได้หรือไม่ (ถ้า popup blocker บล็อก)
        if (!newWindow || newWindow.closed || typeof newWindow.closed == 'undefined') {
            // ถ้าเปิดไม่ได้ ให้ใช้วิธี fallback
            showAlert('warning', 'ไม่สามารถเปิดแท็บใหม่ได้', 
                'เบราว์เซอร์ป้องกันการเปิดหน้าต่างใหม่ กรุณาอนุญาต popup หรือคลิกที่รูปภาพเพื่อดูใน modal');
            
            // เปิด modal แทน
            openImageModal(imageUrl, title);
        } else {
            // สำเร็จ - แสดงข้อความแจ้ง
            showAlert('success', 'เปิดรูปภาพในแท็บใหม่แล้ว', 'รูปภาพจะแสดงในแท็บใหม่');
        }
    } catch (error) {
        console.error('Error opening image in new tab:', error);
        // fallback เป็น modal
        openImageModal(imageUrl, title);
    }
}


// ===========================================
// UTILITY FUNCTIONS FOR RECORDS
// ===========================================

function getStatusClass(status) {
   switch (status) {
       case '🟠รอดำเนินการ':
           return 'bg-red-100 text-red-800 border-red-200';
       case '🔵สำรวจหน้างาน/แก้ไข':
           return 'bg-blue-100 text-blue-800 border-blue-200';
       case '🟢จบงาน':
           return 'bg-green-100 text-green-800 border-green-200';
       default:
           return 'bg-gray-100 text-gray-800 border-gray-200';
   }
}

function getStatusIcon(status) {
   switch (status) {
       case '🟠รอดำเนินการ':
           return '<i class="fas fa-clock mr-1"></i>';
       case '🔵สำรวจหน้างาน/แก้ไข':
           return '<i class="fas fa-tools mr-1"></i>';
       case '🟢จบงาน':
           return '<i class="fas fa-check-circle mr-1"></i>';
       default:
           return '';
   }
}
// ปรับปรุงฟังก์ชัน getPriorityClass (ถ้ายังไม่มี)
function getPriorityClass(priority) {
    switch (priority) {
        case 'สูง':
        case 'ด่วน':
            return 'bg-red-100 text-red-800 border-red-200';
        case 'ปานกลาง':
            return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'ต่ำ':
            return 'bg-green-100 text-green-800 border-green-200';
        default:
            return 'bg-gray-100 text-gray-800 border-gray-200';
    }
}

// แก้ไข escapeRegex ให้ปลอดภัย
function escapeRegex(string) {
    try {
        if (!string || typeof string !== 'string') return '';
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    } catch (error) {
        console.warn('Escape regex error:', error);
        return '';
    }
}

// ===========================================
// ORIGINAL ADMIN FUNCTIONS (ปรับปรุงแล้ว)
// ===========================================

function editRecord(id) {
   if (!id) {
       showAlert('error', 'ไม่พบรหัสงาน');
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleEditRecordSuccess)
       .withFailureHandler(handleEditRecordError)
       .findRecord(id);
}


</script>