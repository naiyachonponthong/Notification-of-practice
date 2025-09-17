<script>
// ===========================================
// LOCATIONS.JS - จัดการหน้าเว็บสถานที่ (ฉบับสมบูรณ์พร้อม Logo)
// ===========================================

// ===========================================
// ตัวแปรสำหรับจัดการสถานที่
// ===========================================

let currentLocationsData = [];
let filteredLocationsData = [];
let currentLocationsPage = 1;
let locationsPerPage = 20;
let currentLocationSearch = '';
let currentBuildingFilter = '';
let selectedLocations = [];

// ตัวแปรสำหรับจัดการโลโก้
let currentLogoData = null;

// ตัวแปรสำหรับจัดการ Modal State
let isModalProcessing = false;
let currentModalTimer = null;

// ===========================================
// ฟังก์ชันจัดการ Modal State
// ===========================================

function clearModal() {
    if (currentModalTimer) {
        clearTimeout(currentModalTimer);
        currentModalTimer = null;
    }
    isModalProcessing = false;
    Swal.close();
}

function safeModal(config) {
    if (isModalProcessing) {
        clearModal();
    }
    isModalProcessing = true;
    return Swal.fire(config);
}

function forceCloseSwal() {
    try {
        if (Swal.isVisible()) {
            Swal.close();
        }
        
        // ลบ DOM elements ที่อาจค้างอยู่
        const swalContainers = document.querySelectorAll('.swal2-container');
        swalContainers.forEach(container => {
            container.remove();
        });
        
        // ลบ class จาก body
        document.body.classList.remove('swal2-shown', 'swal2-height-auto');
        document.documentElement.classList.remove('swal2-shown', 'swal2-height-auto');
        
        // คืนค่า overflow ให้ body
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
        
    } catch (error) {
        console.warn('Error closing Swal:', error);
    }
}

function showSimpleSuccess(title, message, callback) {
    forceCloseSwal(); // ปิด popup เดิมก่อน
    
    Swal.fire({
        icon: 'success',
        title: title,
        text: message,
        timer: 1500,
        timerProgressBar: true,
        showConfirmButton: false,
        allowOutsideClick: false,
        allowEscapeKey: true,
        customClass: {
            popup: 'success-animation'
        }
    }).then(() => {
        forceCloseSwal();
        if (callback && typeof callback === 'function') {
            setTimeout(callback, 100);
        }
    });
    
    // Force close หลัง 2 วินาที
    setTimeout(() => {
        forceCloseSwal();
        if (callback && typeof callback === 'function') {
            callback();
        }
    }, 2000);
}

// ===========================================
// ฟังก์ชันหลักสำหรับจัดการแท็บ
// ===========================================

function switchConfigTab(tabName) {
    // ซ่อนแท็บทั้งหมด
    $('.config-tab-content').addClass('hidden');
    $('.config-nav-tab').removeClass('active border-indigo-500 text-indigo-600')
        .addClass('border-transparent text-gray-500');
    
    // แสดงแท็บที่เลือก
    $(`#${tabName}ConfigTab`).removeClass('hidden');
    $(`#configTab${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`)
        .addClass('active border-indigo-500 text-indigo-600')
        .removeClass('border-transparent text-gray-500');
    
    // โหลดข้อมูลตามแท็บ
    if (tabName === 'locations') {
        if (currentLocationsData.length === 0) {
            loadLocationsData();
        } else {
            displayLocationsData(filteredLocationsData);
        }
    } else if (tabName === 'settings') {
        loadSystemConfig();
    }
}

// ===========================================
// โหลดและแสดงข้อมูลสถานที่
// ===========================================

function loadLocationsData() {
    if (!currentSession) {
        showAlert('warning', 'กรุณาเข้าสู่ระบบก่อน');
        return;
    }
    
    console.log('กำลังโหลดข้อมูลสถานที่...');
    showLocationsLoading();
    
    // เพิ่ม timeout protection
    const loadPromise = new Promise((resolve, reject) => {
        google.script.run
            .withSuccessHandler(resolve)
            .withFailureHandler(reject)
            .getLocations(currentSession.sessionId);
    });
    
    withTimeout(loadPromise, 30000)
        .then(handleLocationsSuccess)
        .catch(handleLocationsError);
}

function withTimeout(promise, timeoutMs = 30000) {
    return Promise.race([
        promise,
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), timeoutMs)
        )
    ]);
}

function showLocationsLoading() {
    $('#locationsContainer').html(`
        <div class="flex flex-col items-center justify-center py-12">
            <div class="custom-spinner h-16 w-16 mb-6"></div>
            <h3 class="text-lg font-medium text-gray-700 mb-2">กำลังโหลดข้อมูลสถานที่</h3>
            <p class="text-gray-500">กรุณารอสักครู่...</p>
            <div class="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p class="text-blue-700 text-sm">
                    <i class="fas fa-info-circle mr-1"></i>
                    หากใช้เวลานานเกินไป กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต
                </p>
            </div>
        </div>
    `);
}

function handleLocationsSuccess(result) {
    console.log('โหลดข้อมูลสถานที่สำเร็จ:', result);
    
    if (result.success) {
        currentLocationsData = result.data || [];
        filteredLocationsData = currentLocationsData;
        currentLocationsPage = 1;
        selectedLocations = [];
        displayLocationsData(filteredLocationsData);
        updateLocationStats();
    } else {
        showAlert('error', 'เกิดข้อผิดพลาด', result.message);
        showEmptyLocations();
    }
}

function handleLocationsError(error) {
    console.error('ข้อผิดพลาดในการโหลดสถานที่:', error);
    
    if (error.message === 'Timeout') {
        handleNetworkError();
    } else {
        showAlert('error', 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
        showEmptyLocations();
    }
}

function handleNetworkError() {
    Swal.fire({
        icon: 'error',
        title: '🌐 ปัญหาการเชื่อมต่อ',
        html: `
            <div class="text-center">
                <p class="text-gray-600 mb-4">ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้</p>
                <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p class="text-yellow-700 text-sm">
                        <i class="fas fa-wifi mr-1"></i>
                        กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต
                    </p>
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: '<i class="fas fa-redo mr-2"></i>ลองใหม่',
        cancelButtonText: '<i class="fas fa-times mr-2"></i>ปิด',
        confirmButtonColor: '#3b82f6'
    }).then((result) => {
        if (result.isConfirmed) {
            loadLocationsData();
        }
    });
}

function showEmptyLocations() {
    $('#locationsContainer').html(`
        <div class="text-center py-12">
            <div class="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                <i class="fas fa-exclamation-triangle text-gray-400 text-3xl"></i>
            </div>
            <h3 class="text-xl font-medium text-gray-700 mb-2">เกิดข้อผิดพลาด</h3>
            <p class="text-gray-500 mb-6">ไม่สามารถโหลดข้อมูลสถานที่ได้</p>
            <div class="flex gap-2 justify-center">
                <button onclick="loadLocationsData()" 
                        class="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg transition-colors">
                    <i class="fas fa-redo mr-2"></i>ลองใหม่
                </button>
                <button onclick="showAddLocationModal()" 
                        class="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors">
                    <i class="fas fa-plus mr-2"></i>เพิ่มสถานที่ใหม่
                </button>
            </div>
        </div>
    `);
}

// ===========================================
// แสดงผลข้อมูลสถานที่แบบใหม่
// ===========================================

function displayLocationsData(locations) {
    const container = $('#locationsContainer');
    
    if (locations.length === 0) {
        if (currentLocationSearch || currentBuildingFilter) {
            // ไม่พบผลการค้นหา
            container.html(`
                <div class="text-center py-12">
                    <div class="w-24 h-24 mx-auto mb-6 bg-yellow-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-search text-yellow-600 text-3xl"></i>
                    </div>
                    <h3 class="text-xl font-medium text-gray-700 mb-2">ไม่พบผลการค้นหา</h3>
                    <p class="text-gray-500 mb-6">ลองเปลี่ยนคำค้นหาหรือเคลียร์ฟิลเตอร์</p>
                    <button onclick="clearAllFilters()" 
                            class="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg transition-colors">
                        <i class="fas fa-eraser mr-2"></i>เคลียร์ฟิลเตอร์
                    </button>
                </div>
            `);
        } else {
            // ไม่มีข้อมูลเลย
            container.html(`
                <div class="text-center py-12">
                    <div class="w-24 h-24 mx-auto mb-6 bg-indigo-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-map-marker-alt text-indigo-600 text-3xl"></i>
                    </div>
                    <h3 class="text-xl font-medium text-gray-700 mb-2">ยังไม่มีข้อมูลสถานที่</h3>
                    <p class="text-gray-500 mb-6">เริ่มต้นด้วยการเพิ่มสถานที่แรกของคุณ</p>
                    <div class="flex gap-2 justify-center">
                        <button onclick="showAddLocationModal()" 
                                class="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg transition-all duration-200 transform hover:scale-105">
                            <i class="fas fa-plus mr-2"></i>เพิ่มสถานที่แรก
                        </button>
                        <button onclick="showImportLocationModal()" 
                                class="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg transition-all duration-200 transform hover:scale-105">
                            <i class="fas fa-upload mr-2"></i>นำเข้าจาก CSV
                        </button>
                    </div>
                </div>
            `);
        }
        return;
    }
    
    // คำนวณ Pagination
    const totalPages = Math.ceil(locations.length / locationsPerPage);
    const startIndex = (currentLocationsPage - 1) * locationsPerPage;
    const endIndex = startIndex + locationsPerPage;
    const currentPageLocations = locations.slice(startIndex, endIndex);
    
    container.html(`
        <div class="space-y-6">
            <!-- Header และ Controls -->
            ${generateLocationHeader(locations.length, totalPages)}
            
            <!-- ตารางข้อมูล -->
            ${generateLocationTable(currentPageLocations, startIndex)}
            
            <!-- Pagination -->
            ${totalPages > 1 ? generateLocationPagination(totalPages, locations.length) : ''}
        </div>
    `);
    
    // เริ่มต้นการค้นหาและฟิลเตอร์
    initializeLocationControls();
    updateBulkActionsUI();
}

function generateLocationHeader(totalLocations, totalPages) {
    return `
        <div class="bg-white rounded-lg border border-gray-200 p-6">
            <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <!-- ข้อมูลสรุป -->
                <div>
                    <h2 class="text-2xl font-bold text-gray-800 mb-2">
                        <i class="fas fa-map-marker-alt text-indigo-600 mr-2"></i>
                        จัดการสถานที่
                    </h2>
                    <p class="text-gray-600">
                        จำนวนสถานที่ทั้งหมด: <span class="font-semibold text-indigo-600">${totalLocations}</span> รายการ
                        ${totalPages > 1 ? ` | หน้า ${currentLocationsPage}/${totalPages}` : ''}
                    </p>
                </div>
                
                <!-- Bulk Actions -->
                <div class="flex items-center gap-2" id="bulkActionsContainer" style="display: none;">
                    <span class="text-sm text-gray-600">
                        เลือกแล้ว <span id="selectedCount">0</span> รายการ
                    </span>
                    <button onclick="deleteSelectedLocations()" 
                            class="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm transition-colors">
                        <i class="fas fa-trash mr-1"></i>ลบที่เลือก
                    </button>
                    <button onclick="clearSelection()" 
                            class="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors">
                        ยกเลิก
                    </button>
                </div>
                
                <!-- ปุ่มจัดการ -->
                <div class="flex flex-wrap gap-2">
                    <button onclick="showAddLocationModal()" 
                            class="btn-primary">
                        <i class="fas fa-plus mr-2"></i>เพิ่มสถานที่
                    </button>
                    <button onclick="showImportLocationModal()" 
                            class="btn-success">
                        <i class="fas fa-upload mr-2"></i>นำเข้า CSV
                    </button>
                    <button onclick="exportLocations()" 
                            class="btn-info">
                        <i class="fas fa-download mr-2"></i>ส่งออก CSV
                    </button>
                </div>
            </div>
            
            <!-- ช่องค้นหาและฟิลเตอร์ -->
            <div class="mt-4 flex flex-col sm:flex-row gap-4">
                <div class="relative flex-1 max-w-md">
                    <input type="text" id="locationSearch" 
                           placeholder="ค้นหาอาคาร, สถานที่, หรือคำอธิบาย..."
                           value="${currentLocationSearch}"
                           class="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                    <i class="fas fa-search absolute left-3 top-4 text-gray-400"></i>
                    ${currentLocationSearch ? `
                        <button onclick="clearLocationSearch()" 
                                class="absolute right-3 top-3 text-gray-400 hover:text-gray-600 p-1">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                </div>
                
                <!-- ฟิลเตอร์อาคาร -->
                <select id="buildingFilter" 
                        class="px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 min-w-48">
                    <option value="">ทุกอาคาร</option>
                    ${getBuildingOptions()}
                </select>
                
                <!-- ปุ่มเคลียร์ฟิลเตอร์ -->
                ${(currentLocationSearch || currentBuildingFilter) ? `
                    <button onclick="clearAllFilters()" 
                            class="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors whitespace-nowrap">
                        <i class="fas fa-eraser mr-2"></i>เคลียร์ทั้งหมด
                    </button>
                ` : ''}
            </div>
            
            ${(currentLocationSearch || currentBuildingFilter) ? `
                <div class="mt-3 flex flex-wrap gap-2">
                    ${currentLocationSearch ? `
                        <span class="inline-flex items-center bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                            <i class="fas fa-search mr-2"></i>
                            ค้นหา: "${currentLocationSearch}"
                            <button onclick="clearLocationSearch()" class="ml-2 text-blue-600 hover:text-blue-800">
                                <i class="fas fa-times"></i>
                            </button>
                        </span>
                    ` : ''}
                    ${currentBuildingFilter ? `
                        <span class="inline-flex items-center bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                            <i class="fas fa-building mr-2"></i>
                            อาคาร: "${currentBuildingFilter}"
                            <button onclick="clearBuildingFilter()" class="ml-2 text-green-600 hover:text-green-800">
                                <i class="fas fa-times"></i>
                            </button>
                        </span>
                    ` : ''}
                </div>
            ` : ''}
        </div>
    `;
}

function generateLocationTable(locations, startIndex) {
    return `
        <div class="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div class="overflow-x-auto location-table-container">
                <table class="w-full">
                    <thead class="bg-gray-50 border-b border-gray-200 sticky-header">
                        <tr>
                            <th class="px-4 py-4 text-left">
                                <input type="checkbox" id="selectAll" onchange="toggleSelectAll()" 
                                       class="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500">
                            </th>
                            <th class="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                                <i class="fas fa-hashtag mr-2"></i>ลำดับ
                            </th>
                            <th class="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                                <i class="fas fa-building mr-2"></i>อาคาร
                            </th>
                            <th class="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                                <i class="fas fa-map-marker-alt mr-2"></i>สถานที่
                            </th>
                            <th class="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                                <i class="fas fa-info-circle mr-2"></i>คำอธิบาย
                            </th>
                            <th class="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                                <i class="fas fa-calendar mr-2"></i>วันที่สร้าง
                            </th>
                            <th class="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                                <i class="fas fa-cog mr-2"></i>จัดการ
                            </th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${locations.map((location, index) => generateLocationRow(location, startIndex + index + 1)).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function generateLocationRow(location, rowNumber) {
    const isSelected = selectedLocations.includes(location.id);
    
    return `
        <tr class="hover:bg-gray-50 transition-colors duration-150 location-row ${isSelected ? 'bg-indigo-50' : ''}">
            <td class="px-4 py-4">
                <input type="checkbox" id="checkbox-${location.id}" 
                       class="location-checkbox w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                       onchange="toggleLocationSelection('${location.id}')" 
                       ${isSelected ? 'checked' : ''}>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="inline-flex items-center justify-center w-8 h-8 bg-gray-100 text-gray-700 text-sm font-medium rounded-full">
                    ${rowNumber}
                </span>
            </td>
            <td class="px-6 py-4">
                <div class="flex items-center">
                    <div class="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                        <i class="fas fa-building text-blue-600"></i>
                    </div>
                    <div>
                        <div class="text-sm font-medium text-gray-900">${escapeHtml(location.building)}</div>
                        <div class="text-xs text-gray-500">อาคาร</div>
                    </div>
                </div>
            </td>
            <td class="px-6 py-4">
                <div class="flex items-center">
                    <div class="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                        <i class="fas fa-map-marker-alt text-green-600"></i>
                    </div>
                    <div>
                        <div class="text-sm font-medium text-gray-900">${escapeHtml(location.location)}</div>
                        <div class="text-xs text-gray-500">สถานที่</div>
                    </div>
                </div>
            </td>
            <td class="px-6 py-4">
                <div class="text-sm text-gray-600">
                    ${location.description ? `
                        <div class="bg-gray-50 rounded-lg p-2 max-w-xs">
                            <i class="fas fa-quote-left text-gray-400 text-xs mr-1"></i>
                            ${escapeHtml(location.description)}
                            <i class="fas fa-quote-right text-gray-400 text-xs ml-1"></i>
                        </div>
                    ` : `
                        <span class="text-gray-400 italic">
                            <i class="fas fa-minus mr-1"></i>ไม่มีคำอธิบาย
                        </span>
                    `}
                </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center">
                <div class="text-sm text-gray-600">
                    ${location.created_at ? `
                        <div class="bg-gray-50 rounded-lg p-2 inline-block">
                            <i class="fas fa-calendar text-gray-400 mr-1"></i>
                            ${formatThaiDate(location.created_at)}
                        </div>
                    ` : `
                        <span class="text-gray-400">-</span>
                    `}
                </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center">
                <div class="flex justify-center space-x-2">
                    <button onclick="editLocation('${location.id}')" 
                            class="group bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-2 rounded-lg transition-all duration-200 transform hover:scale-105"
                            title="แก้ไขสถานที่" data-tooltip="แก้ไขสถานที่">
                        <i class="fas fa-edit group-hover:scale-110 transition-transform"></i>
                    </button>
                    <button onclick="deleteLocation('${location.id}')" 
                            class="group bg-red-100 hover:bg-red-200 text-red-700 px-3 py-2 rounded-lg transition-all duration-200 transform hover:scale-105"
                            title="ลบสถานที่" data-tooltip="ลบสถานที่">
                        <i class="fas fa-trash group-hover:scale-110 transition-transform"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// ===========================================
// ฟังก์ชัน Pagination ใหม่
// ===========================================

function generateLocationPagination(totalPages, totalRecords) {
    return `
        <div class="bg-white rounded-lg border border-gray-200 px-6 py-4">
            <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
                <!-- ข้อมูลหน้า -->
                <div class="text-sm text-gray-600">
                    <i class="fas fa-info-circle mr-1"></i>
                    แสดง ${((currentLocationsPage - 1) * locationsPerPage) + 1}-${Math.min(currentLocationsPage * locationsPerPage, totalRecords)} 
                    จาก ${totalRecords} รายการ
                </div>
                
                <!-- ปุ่มควบคุม -->
                <div class="flex items-center space-x-2">
                    <!-- ปุ่มไปหน้าแรก -->
                    <button onclick="goToLocationsPage(1)" 
                            ${currentLocationsPage === 1 ? 'disabled' : ''}
                            class="page-btn" title="หน้าแรก">
                        <i class="fas fa-angle-double-left"></i>
                    </button>
                    
                    <!-- ปุ่มก่อนหน้า -->
                    <button onclick="changeLocationsPage(-1)" 
                            ${currentLocationsPage === 1 ? 'disabled' : ''}
                            class="page-btn">
                        <i class="fas fa-chevron-left mr-1"></i>
                        <span class="hidden sm:inline">ก่อนหน้า</span>
                    </button>
                    
                    <!-- หมายเลขหน้า -->
                    <div class="flex space-x-1">
                        ${generatePageNumbers(currentLocationsPage, totalPages)}
                    </div>
                    
                    <!-- ปุ่มถัดไป -->
                    <button onclick="changeLocationsPage(1)" 
                            ${currentLocationsPage === totalPages ? 'disabled' : ''}
                            class="page-btn">
                        <span class="hidden sm:inline">ถัดไป</span>
                        <i class="fas fa-chevron-right ml-1"></i>
                    </button>
                    
                    <!-- ปุ่มไปหน้าสุดท้าย -->
                    <button onclick="goToLocationsPage(${totalPages})" 
                            ${currentLocationsPage === totalPages ? 'disabled' : ''}
                            class="page-btn" title="หน้าสุดท้าย">
                        <i class="fas fa-angle-double-right"></i>
                    </button>
                </div>
                
                <!-- ไปหน้าที่ต้องการ -->
               <div class="flex items-center space-x-2">
                   <span class="text-sm text-gray-600">ไปหน้า:</span>
                   <input type="number" min="1" max="${totalPages}" value="${currentLocationsPage}"
                          onchange="goToLocationsPage(parseInt(this.value))"
                          class="w-16 px-2 py-1 text-sm border border-gray-300 rounded text-center focus:ring-2 focus:ring-indigo-500">
                   <span class="text-sm text-gray-600">/${totalPages}</span>
               </div>
           </div>
       </div>
   `;
}

function generatePageNumbers(currentPage, totalPages) {
   let pages = '';
   const maxVisible = 5;
   let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
   let end = Math.min(totalPages, start + maxVisible - 1);
   
   if (end - start + 1 < maxVisible) {
       start = Math.max(1, end - maxVisible + 1);
   }
   
   // หน้าแรก
   if (start > 1) {
       pages += `<button onclick="goToLocationsPage(1)" class="page-btn">1</button>`;
       if (start > 2) {
           pages += '<span class="px-2 text-gray-400">...</span>';
       }
   }
   
   // หมายเลขหน้า
   for (let i = start; i <= end; i++) {
       pages += `
           <button onclick="goToLocationsPage(${i})" 
                   class="page-btn ${i === currentPage ? 'active' : ''}">${i}</button>
       `;
   }
   
   // หน้าสุดท้าย
   if (end < totalPages) {
       if (end < totalPages - 1) {
           pages += '<span class="px-2 text-gray-400">...</span>';
       }
       pages += `<button onclick="goToLocationsPage(${totalPages})" class="page-btn">${totalPages}</button>`;
   }
   
   return pages;
}

// ===========================================
// ฟังก์ชันควบคุม Pagination
// ===========================================

function changeLocationsPage(direction) {
   const totalPages = Math.ceil(filteredLocationsData.length / locationsPerPage);
   const newPage = currentLocationsPage + direction;
   
   if (newPage >= 1 && newPage <= totalPages) {
       currentLocationsPage = newPage;
       displayLocationsData(filteredLocationsData);
       
       // เลื่อนขึ้นมาด้านบน
       document.querySelector('#locationsContainer').scrollIntoView({ 
           behavior: 'smooth', 
           block: 'start' 
       });
   }
}

function goToLocationsPage(page) {
   const totalPages = Math.ceil(filteredLocationsData.length / locationsPerPage);
   
   if (page >= 1 && page <= totalPages && page !== currentLocationsPage) {
       currentLocationsPage = page;
       displayLocationsData(filteredLocationsData);
       
       // เลื่อนขึ้นมาด้านบน
       document.querySelector('#locationsContainer').scrollIntoView({ 
           behavior: 'smooth', 
           block: 'start' 
       });
   }
}

// ===========================================
// ฟังก์ชันค้นหาและฟิลเตอร์
// ===========================================

function initializeLocationControls() {
   // ตั้งค่า search input
   $('#locationSearch').off('input').on('input', debounce(filterLocations, 300));
   
   // ตั้งค่า building filter
   $('#buildingFilter').off('change').on('change', filterByBuilding);
   
   // ตั้งค่าค่าปัจจุบัน
   $('#buildingFilter').val(currentBuildingFilter);
}

function filterLocations() {
   const searchTerm = $('#locationSearch').val().toLowerCase().trim();
   currentLocationSearch = searchTerm;
   applyAllFilters();
}

function filterByBuilding() {
   currentBuildingFilter = $('#buildingFilter').val();
   applyAllFilters();
}

function applyAllFilters() {
   let filtered = currentLocationsData;
   
   // ฟิลเตอร์ตามคำค้นหา
   if (currentLocationSearch) {
       filtered = filtered.filter(location => 
           location.building.toLowerCase().includes(currentLocationSearch) ||
           location.location.toLowerCase().includes(currentLocationSearch) ||
           (location.description && location.description.toLowerCase().includes(currentLocationSearch))
       );
   }
   
   // ฟิลเตอร์ตามอาคาร
   if (currentBuildingFilter) {
       filtered = filtered.filter(location => 
           location.building === currentBuildingFilter
       );
   }
   
   filteredLocationsData = filtered;
   currentLocationsPage = 1;
   selectedLocations = []; // เคลียร์การเลือก
   displayLocationsData(filteredLocationsData);
   updateLocationStats();
}

function clearLocationSearch() {
   $('#locationSearch').val('');
   currentLocationSearch = '';
   applyAllFilters();
}

function clearBuildingFilter() {
   $('#buildingFilter').val('');
   currentBuildingFilter = '';
   applyAllFilters();
}

function clearAllFilters() {
   $('#locationSearch').val('');
   $('#buildingFilter').val('');
   currentLocationSearch = '';
   currentBuildingFilter = '';
   applyAllFilters();
}

function getBuildingOptions() {
   const buildings = [...new Set(currentLocationsData.map(loc => loc.building))];
   return buildings.sort().map(building => 
       `<option value="${escapeHtml(building)}" ${building === currentBuildingFilter ? 'selected' : ''}>${escapeHtml(building)}</option>`
   ).join('');
}

// ===========================================
// ฟังก์ชัน Bulk Actions
// ===========================================

function toggleLocationSelection(locationId) {
   const index = selectedLocations.indexOf(locationId);
   if (index > -1) {
       selectedLocations.splice(index, 1);
   } else {
       selectedLocations.push(locationId);
   }
   
   updateBulkActionsUI();
   updateSelectAllCheckbox();
}

function toggleSelectAll() {
   const selectAllCheckbox = $('#selectAll');
   const currentPageLocations = getCurrentPageLocationIds();
   
   if (selectAllCheckbox.is(':checked')) {
       // เลือกทั้งหมดในหน้าปัจจุบัน
       currentPageLocations.forEach(id => {
           if (!selectedLocations.includes(id)) {
               selectedLocations.push(id);
           }
       });
   } else {
       // ยกเลิกการเลือกทั้งหมดในหน้าปัจจุบัน
       selectedLocations = selectedLocations.filter(id => !currentPageLocations.includes(id));
   }
   
   updateBulkActionsUI();
}

function getCurrentPageLocationIds() {
   const startIndex = (currentLocationsPage - 1) * locationsPerPage;
   const endIndex = startIndex + locationsPerPage;
   return filteredLocationsData.slice(startIndex, endIndex).map(loc => loc.id);
}

function updateSelectAllCheckbox() {
   const currentPageIds = getCurrentPageLocationIds();
   const selectedInCurrentPage = currentPageIds.filter(id => selectedLocations.includes(id));
   
   const selectAllCheckbox = $('#selectAll');
   
   if (selectedInCurrentPage.length === 0) {
       selectAllCheckbox.prop('checked', false).prop('indeterminate', false);
   } else if (selectedInCurrentPage.length === currentPageIds.length) {
       selectAllCheckbox.prop('checked', true).prop('indeterminate', false);
   } else {
       selectAllCheckbox.prop('checked', false).prop('indeterminate', true);
   }
}

function updateBulkActionsUI() {
   const count = selectedLocations.length;
   $('#selectedCount').text(count);
   
   if (count > 0) {
       $('#bulkActionsContainer').fadeIn(200);
   } else {
       $('#bulkActionsContainer').fadeOut(200);
   }
   
   // อัพเดท checkbox ในตาราง
   $('.location-checkbox').each(function() {
       const locationId = $(this).attr('id').replace('checkbox-', '');
       $(this).prop('checked', selectedLocations.includes(locationId));
       
       // อัพเดท row highlight
       const row = $(this).closest('tr');
       if (selectedLocations.includes(locationId)) {
           row.addClass('bg-indigo-50');
       } else {
           row.removeClass('bg-indigo-50');
       }
   });
   
   updateSelectAllCheckbox();
}

function clearSelection() {
   selectedLocations = [];
   $('.location-checkbox').prop('checked', false);
   $('tr').removeClass('bg-indigo-50');
   updateBulkActionsUI();
}

function deleteSelectedLocations() {
   if (selectedLocations.length === 0) {
       showAlert('warning', 'กรุณาเลือกสถานที่ที่ต้องการลบ');
       return;
   }
   
   const selectedLocationData = currentLocationsData.filter(loc => selectedLocations.includes(loc.id));
   
   Swal.fire({
       title: '⚠️ ยืนยันการลบหลายสถานที่',
       html: `
           <div class="text-left">
               <div class="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                   <h4 class="text-red-800 font-medium mb-3">
                       <i class="fas fa-exclamation-triangle mr-2"></i>
                       คุณกำลังจะลบ ${selectedLocations.length} สถานที่:
                   </h4>
                   <div class="bg-white rounded-lg p-3 border border-red-100 max-h-48 overflow-y-auto">
                       ${selectedLocationData.map(loc => `
                           <div class="flex items-center py-1">
                               <i class="fas fa-building text-blue-500 mr-2"></i>
                               <span class="font-medium">${escapeHtml(loc.building)}</span>
                               <i class="fas fa-arrow-right text-gray-400 mx-2"></i>
                               <i class="fas fa-map-marker-alt text-green-500 mr-2"></i>
                               <span>${escapeHtml(loc.location)}</span>
                           </div>
                       `).join('')}
                   </div>
               </div>
               
               <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                   <div class="flex items-start space-x-3">
                       <i class="fas fa-info-circle text-yellow-600 text-lg flex-shrink-0 mt-1"></i>
                       <div class="text-yellow-800">
                           <h5 class="font-medium mb-2">ผลกระทบของการลบ:</h5>
                           <ul class="text-sm space-y-1 list-disc list-inside ml-4">
                               <li>สถานที่เหล่านี้จะถูกซ่อนจากรายการเลือก</li>
                               <li>ไม่สามารถเลือกสถานที่เหล่านี้ในการแจ้งปัญหาใหม่ได้</li>
                               <li>ข้อมูลการแจ้งปัญหาเดิมจะยังคงอยู่</li>
                               <li>สามารถกู้คืนได้โดยผู้ดูแลระบบ</li>
                           </ul>
                       </div>
                   </div>
               </div>
           </div>
       `,
       icon: 'warning',
       showCancelButton: true,
       confirmButtonColor: '#dc2626',
       cancelButtonColor: '#6b7280',
       confirmButtonText: `<i class="fas fa-trash mr-2"></i>ยืนยันลบ ${selectedLocations.length} รายการ`,
       cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
       reverseButtons: true,
       customClass: {
           popup: 'swal2-popup-large'
       },
       focusCancel: true
   }).then((result) => {
       if (result.isConfirmed) {
           processBulkDelete();
       }
   });
}

function processBulkDelete() {
   Swal.fire({
       title: 'กำลังลบสถานที่...',
       html: `
           <div class="text-center py-4">
               <div class="custom-spinner h-12 w-12 mx-auto mb-4"></div>
               <p class="text-gray-600 mb-2">กำลังลบ ${selectedLocations.length} สถานที่</p>
               <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
                   <p class="text-blue-700 text-sm">กรุณารอสักครู่...</p>
               </div>
           </div>
       `,
       allowOutsideClick: false,
       allowEscapeKey: false,
       showConfirmButton: false
   });
   
   // ลบทีละรายการ
   Promise.all(selectedLocations.map(locationId => {
       return new Promise((resolve, reject) => {
           google.script.run
               .withSuccessHandler(resolve)
               .withFailureHandler(reject)
               .deleteLocation(locationId, currentSession.sessionId);
       });
   }))
   .then(results => {
       const successCount = results.filter(r => r.success).length;
       const failedCount = results.length - successCount;
       
       if (failedCount === 0) {
           showSimpleSuccess(
               '🎉 ลบสถานที่สำเร็จ!',
               `ลบสถานที่ทั้งหมด ${successCount} รายการเรียบร้อยแล้ว`,
               () => {
                   selectedLocations = [];
                   loadLocationsData();
               }
           );
       } else {
           Swal.fire({
               icon: 'warning',
               title: '⚠️ ลบสถานที่เสร็จสิ้น',
               html: `
                   <div class="text-center">
                       <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                           <p class="text-yellow-700 font-medium">
                               ลบสำเร็จ: ${successCount} รายการ<br>
                               ลบไม่สำเร็จ: ${failedCount} รายการ
                           </p>
                       </div>
                   </div>
               `,
               confirmButtonColor: '#f59e0b'
           });
       }
       
       // โหลดข้อมูลใหม่
       selectedLocations = [];
       loadLocationsData();
   })
   .catch(error => {
       console.error('Bulk delete error:', error);
       showLocationError('เกิดข้อผิดพลาด', 'ไม่สามารถลบสถานที่ได้ กรุณาลองใหม่อีกครั้ง');
   });
}

// ===========================================
// อัพเดทสถิติ
// ===========================================

function updateLocationStats() {
   const totalLocations = filteredLocationsData.length;
   const buildings = [...new Set(filteredLocationsData.map(loc => loc.building))];
   const recentlyAdded = filteredLocationsData.filter(loc => {
       const addedDate = new Date(loc.created_at);
       const weekAgo = new Date();
       weekAgo.setDate(weekAgo.getDate() - 7);
       return addedDate > weekAgo;
   }).length;
   
   const avgPerBuilding = buildings.length > 0 ? Math.round(totalLocations / buildings.length) : 0;
   
   $('#locationsStats').html(`
       <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
           <div class="bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-lg p-6 text-white transform hover:scale-105 transition-transform duration-200">
               <div class="flex items-center justify-between">
                   <div>
                       <p class="text-indigo-100 text-sm font-medium">สถานที่ทั้งหมด</p>
                       <p class="text-3xl font-bold">${totalLocations}</p>
                       <p class="text-indigo-100 text-xs mt-1">รายการ</p>
                   </div>
                   <div class="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                       <i class="fas fa-map-marker-alt text-2xl"></i>
                   </div>
               </div>
           </div>
           
           <div class="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white transform hover:scale-105 transition-transform duration-200">
               <div class="flex items-center justify-between">
                   <div>
                       <p class="text-blue-100 text-sm font-medium">อาคารทั้งหมด</p>
                       <p class="text-3xl font-bold">${buildings.length}</p>
                       <p class="text-blue-100 text-xs mt-1">อาคาร</p>
                   </div>
                   <div class="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                       <i class="fas fa-building text-2xl"></i>
                   </div>
               </div>
           </div>
           
           <div class="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-white transform hover:scale-105 transition-transform duration-200">
               <div class="flex items-center justify-between">
                   <div>
                       <p class="text-green-100 text-sm font-medium">เพิ่มใหม่ (7 วัน)</p>
                       <p class="text-3xl font-bold">${recentlyAdded}</p>
                       <p class="text-green-100 text-xs mt-1">รายการ</p>
                   </div>
                   <div class="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                       <i class="fas fa-plus-circle text-2xl"></i>
                   </div>
               </div>
           </div>
           
           <div class="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-6 text-white transform hover:scale-105 transition-transform duration-200">
               <div class="flex items-center justify-between">
                   <div>
                       <p class="text-purple-100 text-sm font-medium">เฉลี่ย/อาคาร</p>
                       <p class="text-3xl font-bold">${avgPerBuilding}</p>
                       <p class="text-purple-100 text-xs mt-1">สถานที่</p>
                   </div>
                   <div class="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                       <i class="fas fa-chart-bar text-2xl"></i>
                   </div>
               </div>
           </div>
       </div>
   `);
}

// ===========================================
// ฟังก์ชันตรวจสอบข้อมูล
// ===========================================

function validateLocationData(data) {
   const errors = [];
   
   // ตรวจสอบชื่ออาคาร
   if (!data.building || data.building.trim().length < 2) {
       errors.push('ชื่ออาคารต้องมีอย่างน้อย 2 ตัวอักษร');
   }
   
   // ตรวจสอบชื่อสถานที่
   if (!data.location || data.location.trim().length < 2) {
       errors.push('ชื่อสถานที่ต้องมีอย่างน้อย 2 ตัวอักษร');
   }
   
   // ตรวจสอบอักขระพิเศษ
   const specialChars = /[<>\"'&]/;
   if (data.building && specialChars.test(data.building)) {
       errors.push('ชื่ออาคารมีอักขระที่ไม่อนุญาต');
   }
   
   if (data.location && specialChars.test(data.location)) {
       errors.push('ชื่อสถานที่มีอักขระที่ไม่อนุญาต');
   }
   
   // ตรวจสอบความยาวสูงสุด
   if (data.building && data.building.length > 100) {
       errors.push('ชื่ออาคารยาวเกินไป (สูงสุด 100 ตัวอักษร)');
   }
   
   if (data.location && data.location.length > 100) {
       errors.push('ชื่อสถานที่ยาวเกินไป (สูงสุด 100 ตัวอักษร)');
   }
   
   if (data.description && data.description.length > 500) {
       errors.push('คำอธิบายยาวเกินไป (สูงสุด 500 ตัวอักษร)');
   }
   
   // ตรวจสอบการซ้ำกัน
   const exists = currentLocationsData.some(loc => 
       loc.building.toLowerCase().trim() === data.building.toLowerCase().trim() &&
       loc.location.toLowerCase().trim() === data.location.toLowerCase().trim()
   );
   
   if (exists) {
       errors.push('มีสถานที่นี้อยู่ในระบบแล้ว');
   }
   
   return errors;
}

function setupCharacterCounters() {
   $('#modalLocationBuilding').on('input', function() {
       const length = $(this).val().length;
       $('#buildingCharCount').text(length);
       
       if (length > 90) {
           $('#buildingCharCount').addClass('text-red-600');
       } else {
           $('#buildingCharCount').removeClass('text-red-600');
       }
   });
   
   $('#modalLocationLocation').on('input', function() {
       const length = $(this).val().length;
       $('#locationCharCount').text(length);
       
       if (length > 90) {
           $('#locationCharCount').addClass('text-red-600');
       } else {
           $('#locationCharCount').removeClass('text-red-600');
       }
   });
   
   $('#modalLocationDescription').on('input', function() {
       const length = $(this).val().length;
       $('#descriptionCharCount').text(length);
       
       if (length > 450) {
           $('#descriptionCharCount').addClass('text-red-600');
       } else {
           $('#descriptionCharCount').removeClass('text-red-600');
       }
   });
   
   // Setup for edit modal
   $('#modalEditLocationBuilding').on('input', function() {
       const length = $(this).val().length;
       $('#editBuildingCharCount').text(length);
       
       if (length > 90) {
           $('#editBuildingCharCount').addClass('text-red-600');
       } else {
           $('#editBuildingCharCount').removeClass('text-red-600');
       }
   });
   
   $('#modalEditLocationLocation').on('input', function() {
       const length = $(this).val().length;
       $('#editLocationCharCount').text(length);
       
       if (length > 90) {
           $('#editLocationCharCount').addClass('text-red-600');
       } else {
           $('#editLocationCharCount').removeClass('text-red-600');
       }
   });
   
   $('#modalEditLocationDescription').on('input', function() {
       const length = $(this).val().length;
       $('#editDescriptionCharCount').text(length);
       
       if (length > 450) {
           $('#editDescriptionCharCount').addClass('text-red-600');
       } else {
           $('#editDescriptionCharCount').removeClass('text-red-600');
       }
   });
}

// ===========================================
// ฟังก์ชันการจัดการสถานที่ (Modal)
// ===========================================

function showAddLocationModal() {
   Swal.fire({
       title: '✨ เพิ่มสถานที่ใหม่',
       html: `
           <form id="addLocationFormModal" class="text-left">
               <div class="space-y-4">
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-2">
                           <i class="fas fa-building text-blue-500 mr-1"></i>
                           ชื่ออาคาร *
                       </label>
                       <input type="text" id="modalLocationBuilding" required
                              maxlength="100" autocomplete="off"
                              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                              placeholder="เช่น อาคาร A ชั้น 1">
                       <div class="text-xs text-gray-500 mt-1">
                           <span id="buildingCharCount">0</span>/100 ตัวอักษร
                       </div>
                   </div>
                   
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-2">
                           <i class="fas fa-map-marker-alt text-green-500 mr-1"></i>
                           ชื่อสถานที่ *
                       </label>
                       <input type="text" id="modalLocationLocation" required
                              maxlength="100" autocomplete="off"
                              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                              placeholder="เช่น ห้องประชุม">
                       <div class="text-xs text-gray-500 mt-1">
                           <span id="locationCharCount">0</span>/100 ตัวอักษร
                       </div>
                   </div>
                   
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-2">
                           <i class="fas fa-info-circle text-gray-500 mr-1"></i>
                           คำอธิบายเพิ่มเติม
                       </label>
                       <textarea id="modalLocationDescription" rows="3"
                                 maxlength="500" autocomplete="off"
                                 class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                                 placeholder="คำอธิบายเพิ่มเติม (ถ้ามี)"></textarea>
                       <div class="text-xs text-gray-500 mt-1">
                           <span id="descriptionCharCount">0</span>/500 ตัวอักษร
                       </div>
                   </div>
                   
                   <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
                       <h4 class="text-blue-800 font-medium text-sm mb-1">
                           <i class="fas fa-lightbulb mr-1"></i>
                           เคล็ดลับ:
                       </h4>
                       <ul class="text-blue-700 text-xs space-y-1">
                           <li>• ใช้ชื่อที่ชัดเจนและเข้าใจง่าย</li>
                           <li>• ระบุชั้นหรือตำแหน่งให้ชัดเจน</li>
                           <li>• เพิ่มคำอธิบายเพื่อความชัดเจน</li>
                       </ul>
                   </div>
               </div>
           </form>
       `,
       showCancelButton: true,
       confirmButtonText: '<i class="fas fa-plus mr-2"></i>เพิ่มสถานที่',
       cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
       confirmButtonColor: '#4f46e5',
       cancelButtonColor: '#6b7280',
       customClass: {
           popup: 'swal2-popup-large',
           confirmButton: 'swal2-confirm-success',
           cancelButton: 'swal2-cancel-default'
       },
       didOpen: () => {
           setupCharacterCounters();
           // Focus ช่องแรก
           setTimeout(() => {
               $('#modalLocationBuilding').focus();
           }, 100);
       },
       preConfirm: () => {
           const building = $('#modalLocationBuilding').val().trim();
           const location = $('#modalLocationLocation').val().trim();
           const description = $('#modalLocationDescription').val().trim();
           
           const formData = { building, location, description };
           const errors = validateLocationData(formData);
           
           if (errors.length > 0) {
               Swal.showValidationMessage(`
                   <div class="text-left">
                       <p class="font-medium text-red-700 mb-2">กรุณาแก้ไขข้อผิดพลาดต่อไปนี้:</p>
                       <ul class="list-disc list-inside text-sm text-red-600 space-y-1">
                           ${errors.map(error => `<li>${error}</li>`).join('')}
                       </ul>
                   </div>
               `);
               return false;
           }
           
           return formData;
       }
   }).then((result) => {
       if (result.isConfirmed) {
           addNewLocation(result.value);
       }
   });
}

function addNewLocation(formData) {
   Swal.fire({
       title: 'กำลังเพิ่มสถานที่...',
       html: `
           <div class="text-center py-4">
               <div class="custom-spinner h-12 w-12 mx-auto mb-4"></div>
               <p class="text-gray-600 mb-2">กำลังบันทึกข้อมูลสถานที่ใหม่</p>
               <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
                   <p class="text-blue-700 text-sm">กรุณารอสักครู่...</p>
               </div>
           </div>
       `,
       allowOutsideClick: false,
       allowEscapeKey: false,
       showConfirmButton: false
   });
   
   withTimeout(
       new Promise((resolve, reject) => {
           google.script.run
               .withSuccessHandler(resolve)
               .withFailureHandler(reject)
               .addLocation(formData, currentSession.sessionId);
       }),
       15000
   )
   .then(handleAddLocationSuccess)
   .catch(handleAddLocationError);
}

function handleAddLocationSuccess(result) {
   if (result.success) {
       showSimpleSuccess(
           '🎉 เพิ่มสถานที่สำเร็จ!',
           'เพิ่มสถานที่ใหม่เรียบร้อยแล้ว',
           () => {
               loadLocationsData();
           }
       );
   } else {
       showLocationError('เพิ่มสถานที่ไม่สำเร็จ', result.message);
   }
}

function handleAddLocationError(error) {
   console.error('Add location error:', error);
   
   if (error.message === 'Timeout') {
       showLocationError('หมดเวลาการเชื่อมต่อ', 'การเพิ่มสถานที่ใช้เวลานานเกินไป กรุณาลองใหม่อีกครั้ง');
   } else {
       showLocationError('เกิดข้อผิดพลาด', 'ไม่สามารถเพิ่มสถานที่ได้ กรุณาลองใหม่อีกครั้ง');
   }
}

function editLocation(locationId) {
   const location = currentLocationsData.find(loc => loc.id === locationId);
   if (!location) {
       showLocationError('ไม่พบข้อมูล', 'ไม่พบข้อมูลสถานที่ที่ต้องการแก้ไข');
       return;
   }
   
   Swal.fire({
       title: '✏️ แก้ไขสถานที่',
       html: `
           <form id="editLocationFormModal" class="text-left">
               <div class="space-y-4">
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-2">
                           <i class="fas fa-building text-blue-500 mr-1"></i>
                           ชื่ออาคาร *
                       </label>
                       <input type="text" id="modalEditLocationBuilding" required
                              maxlength="100" autocomplete="off"
                              value="${escapeHtml(location.building)}"
                              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                       <div class="text-xs text-gray-500 mt-1">
                           <span id="editBuildingCharCount">${location.building.length}</span>/100 ตัวอักษร
                       </div>
                   </div>
                   
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-2">
                           <i class="fas fa-map-marker-alt text-green-500 mr-1"></i>
                           ชื่อสถานที่ *
                       </label>
                       <input type="text" id="modalEditLocationLocation" required
                              maxlength="100" autocomplete="off"
                              value="${escapeHtml(location.location)}"
                              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                       <div class="text-xs text-gray-500 mt-1">
                           <span id="editLocationCharCount">${location.location.length}</span>/100 ตัวอักษร
                       </div>
                   </div>
                   
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-2">
                           <i class="fas fa-info-circle text-gray-500 mr-1"></i>
                           คำอธิบายเพิ่มเติม
                       </label>
                       <textarea id="modalEditLocationDescription" rows="3"
                                 maxlength="500" autocomplete="off"
                                 class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none">${escapeHtml(location.description || '')}</textarea>
                       <div class="text-xs text-gray-500 mt-1">
                           <span id="editDescriptionCharCount">${(location.description || '').length}</span>/500 ตัวอักษร
                       </div>
                   </div>
                   
                   <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                       <h4 class="text-yellow-800 font-medium text-sm mb-1">
                           <i class="fas fa-exclamation-triangle mr-1"></i>
                           หมายเหตุ:
                       </h4>
                       <p class="text-yellow-700 text-xs">
                           การแก้ไขจะมีผลกับการแจ้งปัญหาใหม่เท่านั้น ข้อมูลเดิมจะไม่เปลี่ยนแปลง
                       </p>
                   </div>
               </div>
           </form>
       `,
       showCancelButton: true,
       confirmButtonText: '<i class="fas fa-save mr-2"></i>บันทึกการแก้ไข',
       cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
       confirmButtonColor: '#3b82f6',
       cancelButtonColor: '#6b7280',
       customClass: {
           popup: 'swal2-popup-large',
           confirmButton: 'swal2-confirm-primary',
           cancelButton: 'swal2-cancel-default'
       },
       didOpen: () => {
           setupCharacterCounters();
           // Focus ช่องแรก
           setTimeout(() => {
               $('#modalEditLocationBuilding').focus().select();
           }, 100);
       },
       preConfirm: () => {
           const building = $('#modalEditLocationBuilding').val().trim();
           const locationName = $('#modalEditLocationLocation').val().trim();
           const description = $('#modalEditLocationDescription').val().trim();
           
           if (!building || !locationName) {
               Swal.showValidationMessage('กรุณากรอกชื่ออาคารและสถานที่');
               return false;
           }
           
           const formData = { building, location: locationName, description };
           
           // ตรวจสอบความยาว
           const errors = [];
           if (building.length < 2) errors.push('ชื่ออาคารต้องมีอย่างน้อย 2 ตัวอักษร');
           if (locationName.length < 2) errors.push('ชื่อสถานที่ต้องมีอย่างน้อย 2 ตัวอักษร');
           if (building.length > 100) errors.push('ชื่ออาคารยาวเกินไป');
           if (locationName.length > 100) errors.push('ชื่อสถานที่ยาวเกินไป');
           if (description.length > 500) errors.push('คำอธิบายยาวเกินไป');
           
           // ตรวจสอบอักขระพิเศษ
           const specialChars = /[<>\"'&]/;
           if (specialChars.test(building)) errors.push('ชื่ออาคารมีอักขระที่ไม่อนุญาต');
           if (specialChars.test(locationName)) errors.push('ชื่อสถานที่มีอักขระที่ไม่อนุญาต');
           
           // ตรวจสอบการซ้ำกัน (ยกเว้นตัวเอง)
           const exists = currentLocationsData.some(loc => 
               loc.id !== location.id &&
               loc.building.toLowerCase().trim() === building.toLowerCase().trim() &&
               loc.location.toLowerCase().trim() === locationName.toLowerCase().trim()
           );
           
           if (exists) errors.push('มีสถานที่นี้อยู่ในระบบแล้ว');
           
           if (errors.length > 0) {
               Swal.showValidationMessage(`
                   <div class="text-left">
                       <p class="font-medium text-red-700 mb-2">กรุณาแก้ไขข้อผิดพลาดต่อไปนี้:</p>
                       <ul class="list-disc list-inside text-sm text-red-600 space-y-1">
                           ${errors.map(error => `<li>${error}</li>`).join('')}
                       </ul>
                   </div>
               `);
               return false;
           }
           
           return formData;
       }
   }).then((result) => {
       if (result.isConfirmed) {
           updateLocation(locationId, result.value);
       }
   });
}

function updateLocation(locationId, formData) {
   Swal.fire({
       title: 'กำลังแก้ไขสถานที่...',
       html: `
           <div class="text-center py-4">
               <div class="custom-spinner h-12 w-12 mx-auto mb-4"></div>
               <p class="text-gray-600 mb-2">กำลังอัพเดทข้อมูลสถานที่</p>
               <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
                   <p class="text-blue-700 text-sm">กรุณารอสักครู่...</p>
               </div>
           </div>
       `,
       allowOutsideClick: false,
       allowEscapeKey: false,
       showConfirmButton: false
   });
   
   withTimeout(
       new Promise((resolve, reject) => {
           google.script.run
               .withSuccessHandler(resolve)
               .withFailureHandler(reject)
               .updateLocation(locationId, formData, currentSession.sessionId);
       }),
       15000
   )
   .then(handleEditLocationSuccess)
   .catch(handleEditLocationError);
}

function handleEditLocationSuccess(result) {
   if (result.success) {
       showSimpleSuccess(
           '✅ แก้ไขสถานที่สำเร็จ!',
           'แก้ไขข้อมูลสถานที่เรียบร้อยแล้ว',
           () => {
               loadLocationsData();
           }
       );
   } else {
       showLocationError('แก้ไขสถานที่ไม่สำเร็จ', result.message);
   }
}

function handleEditLocationError(error) {
   console.error('Edit location error:', error);
   
   if (error.message === 'Timeout') {
       showLocationError('หมดเวลาการเชื่อมต่อ', 'การแก้ไขสถานที่ใช้เวลานานเกินไป กรุณาลองใหม่อีกครั้ง');
   } else {
       showLocationError('เกิดข้อผิดพลาด', 'ไม่สามารถแก้ไขสถานที่ได้ กรุณาลองใหม่อีกครั้ง');
   }
}

// ===========================================
// ฟังก์ชันลบสถานที่ (ปรับปรุงแล้ว)
// ===========================================

function deleteLocation(locationId) {
   const location = currentLocationsData.find(loc => loc.id === locationId);
   if (!location) {
       showLocationError('ไม่พบข้อมูล', 'ไม่พบข้อมูลสถานที่ที่ต้องการลบ');
       return;
   }
   
   Swal.fire({
       title: '⚠️ ยืนยันการลบสถานที่',
       html: `
           <div class="text-left">
               <div class="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                   <div class="flex items-start space-x-3">
                       <div class="flex-shrink-0">
                           <i class="fas fa-exclamation-triangle text-red-500 text-xl"></i>
                       </div>
                       <div class="flex-1">
                           <h4 class="text-red-800 font-medium mb-3">คุณกำลังจะลบสถานที่:</h4>
                           <div class="bg-white rounded-lg p-3 border border-red-100">
                               <div class="space-y-2">
                                   <p class="flex items-center">
                                       <i class="fas fa-building text-blue-500 mr-2"></i>
                                       <span class="font-medium">อาคาร:</span>
                                       <span class="ml-2 bg-blue-100 px-2 py-1 rounded text-sm">${escapeHtml(location.building)}</span>
                                   </p>
                                   <p class="flex items-center">
                                       <i class="fas fa-map-marker-alt text-green-500 mr-2"></i>
                                       <span class="font-medium">สถานที่:</span>
                                       <span class="ml-2 bg-green-100 px-2 py-1 rounded text-sm">${escapeHtml(location.location)}</span>
                                   </p>
                                   ${location.description ? `
                                       <p class="flex items-start">
                                           <i class="fas fa-info-circle text-gray-500 mr-2 mt-1"></i>
                                           <span class="font-medium">คำอธิบาย:</span>
                                           <span class="ml-2 bg-gray-100 px-2 py-1 rounded text-sm">${escapeHtml(location.description)}</span>
                                       </p>
                                   ` : ''}
                               </div>
                           </div>
                       </div>
                   </div>
               </div>
               
               <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                   <div class="flex items-start space-x-3">
                       <i class="fas fa-info-circle text-yellow-600 text-lg flex-shrink-0 mt-1"></i>
                       <div class="text-yellow-800">
                           <h5 class="font-medium mb-2">ผลกระทบของการลบ:</h5>
                           <ul class="text-sm space-y-1 list-disc list-inside ml-4">
                               <li>สถานที่นี้จะถูกซ่อนจากรายการเลือก</li>
                               <li>ไม่สามารถเลือกสถานที่นี้ในการแจ้งปัญหาใหม่ได้</li>
                               <li>ข้อมูลการแจ้งปัญหาเดิมจะยังคงอยู่</li>
                               <li>สามารถกู้คืนได้โดยผู้ดูแลระบบ</li>
                           </ul>
                       </div>
                   </div>
               </div>
           </div>
       `,
       icon: 'warning',
       showCancelButton: true,
       confirmButtonColor: '#dc2626',
       cancelButtonColor: '#6b7280',
       confirmButtonText: '<i class="fas fa-trash mr-2"></i>ยืนยันการลบ',
       cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
       reverseButtons: true,
       customClass: {
           popup: 'swal2-popup-large',
           confirmButton: 'swal2-confirm-delete',
           cancelButton: 'swal2-cancel-default'
       },
       focusCancel: true
   }).then((result) => {
       if (result.isConfirmed) {
           processDeleteLocation(locationId);
       }
   });
}

function processDeleteLocation(locationId) {
   Swal.fire({
       title: 'กำลังลบสถานที่...',
       html: `
           <div class="text-center py-4">
               <div class="custom-spinner h-12 w-12 mx-auto mb-4"></div>
               <p class="text-gray-600 mb-2">กำลังดำเนินการลบสถานที่</p>
               <div class="bg-red-50 border border-red-200 rounded-lg p-3">
                   <p class="text-red-700 text-sm">กรุณารอสักครู่...</p>
               </div>
           </div>
       `,
       allowOutsideClick: false,
       allowEscapeKey: false,
       showConfirmButton: false
   });
   
   withTimeout(
       new Promise((resolve, reject) => {
           google.script.run
               .withSuccessHandler(resolve)
               .withFailureHandler(reject)
               .deleteLocation(locationId, currentSession.sessionId);
       }),
       15000
   )
   .then(handleDeleteLocationSuccess)
   .catch(handleDeleteLocationError);
}

</script>