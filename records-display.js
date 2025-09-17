<script>
// ===========================================
// TRACKING FUNCTIONS - ปรับปรุงใหม่
// ===========================================

function displayTrackingResults(data) {
    const resultsDiv = $('#trackingResults');
    
    if (!data || data.length === 0) {
        resultsDiv.html(`
            <div class="text-center py-12">
                <i class="fas fa-inbox text-6xl text-gray-300 mb-4"></i>
                <h3 class="text-lg font-medium text-gray-600 mb-2">ไม่พบข้อมูล</h3>
                <p class="text-gray-500">ไม่พบการแจ้งปัญหาสำหรับเบอร์โทรนี้</p>
            </div>
        `).removeClass('hidden');
        return;
    }
    
    try {
        data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } catch (error) {
        console.error('Sort tracking data error:', error);
    }
    
    let html = `
        <div class="mb-4">
            <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div class="flex items-center gap-3">
                    <i class="fas fa-info-circle text-blue-600 text-xl"></i>
                    <div>
                        <h3 class="font-semibold text-blue-800">ผลการค้นหา</h3>
                        <p class="text-sm text-blue-700">พบงาน ${data.length} รายการสำหรับเบอร์โทร ${$('#trackingTel').val()}</p>
                    </div>
                </div>
            </div>
        </div>
        <div class="space-y-6">
    `;
    
    data.forEach((record, index) => {
        try {
            const statusClass = getStatusClass(record.status);
            const statusIcon = getStatusIcon(record.status);
            const canRate = record.status === '🟢จบงาน';
            const isAccepted = record.accept_status === 'รับทราบ';
            const priorityClass = getPriorityClass(record.priority);
            
            // นับจำนวนรูปภาพ
            const imageCount = [record.pic_before, record.pic_onsite, record.pic_after].filter(Boolean).length;
            
            html += `
                <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow duration-200">
                    <!-- Header Card -->
                    <div class="bg-gradient-to-r from-gray-50 to-blue-50 px-6 py-4 border-b border-gray-200">
                        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                                    <i class="fas fa-ticket-alt text-indigo-600"></i>
                                </div>
                                <div>
                                    <h4 class="text-lg font-bold text-gray-800">รหัสงาน: ${record.id || '-'}</h4>
                                    <p class="text-sm text-gray-600">แจ้งเมื่อ ${formatDate(record.created_at)}</p>
                                </div>
                            </div>
                            <div class="flex items-center gap-2">
                                ${record.priority && record.priority !== 'ปกติ' ? `
                                    <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${priorityClass}">
                                        <i class="fas fa-exclamation-triangle mr-1"></i>${record.priority}
                                    </span>
                                ` : ''}
                                <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusClass}">
                                    ${statusIcon} ${record.status || '-'}
                                </span>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Content Card -->
                    <div class="p-6">
                        <!-- ประเภทปัญหาและสถานที่ -->
                        <div class="mb-6">
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div class="bg-gray-50 rounded-lg p-4">
                                    <div class="flex items-center gap-2 mb-2">
                                        <i class="fas fa-tools text-orange-500"></i>
                                        <span class="text-sm font-medium text-gray-700">ประเภทปัญหา</span>
                                    </div>
                                    <p class="font-semibold text-gray-900">${escapeHtml(record.subject || '-')}</p>
                                </div>
                                
                                <div class="bg-gray-50 rounded-lg p-4">
                                    <div class="flex items-center gap-2 mb-2">
                                        <i class="fas fa-map-marker-alt text-red-500"></i>
                                        <span class="text-sm font-medium text-gray-700">สถานที่</span>
                                    </div>
                                    <p class="font-semibold text-gray-900">${escapeHtml((record.building || '') + ' - ' + (record.location || ''))}</p>
                                </div>
                            </div>
                        </div>
                        
                        <!-- รายละเอียดปัญหา -->
                        ${record.details ? `
                            <div class="mb-6">
                                <div class="bg-orange-50 border border-orange-200 rounded-lg p-4">
                                    <div class="flex items-start gap-3">
                                        <i class="fas fa-comment-alt text-orange-600 mt-1"></i>
                                        <div class="flex-1">
                                            <h5 class="font-medium text-orange-800 mb-2">รายละเอียดปัญหา</h5>
                                            <p class="text-gray-800 whitespace-pre-wrap leading-relaxed">${escapeHtml(record.details)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ` : ''}
                        
                        <!-- รายละเอียดจาก Admin -->
                        ${record.details_admin ? `
                            <div class="mb-6">
                                <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <div class="flex items-start gap-3">
                                        <i class="fas fa-user-shield text-blue-600 mt-1"></i>
                                        <div class="flex-1">
                                            <h5 class="font-medium text-blue-800 mb-2">ความคืบหน้าจากทีมงาน</h5>
                                            <p class="text-gray-800 whitespace-pre-wrap leading-relaxed">${escapeHtml(record.details_admin)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ` : ''}
                        
                        <!-- วันที่คาดว่าเสร็จ -->
                        ${record.date_admin ? `
                            <div class="mb-6">
                                <div class="bg-green-50 border border-green-200 rounded-lg p-4">
                                    <div class="flex items-center gap-3">
                                        <i class="fas fa-calendar-check text-green-600"></i>
                                        <div>
                                            <span class="text-sm font-medium text-green-700">วันที่คาดว่าเสร็จ</span>
                                            <p class="font-semibold text-green-800">${escapeHtml(record.date_admin)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ` : ''}
                        
                        <!-- Progress Timeline -->
                        <div class="mb-6">
                            <h5 class="font-medium text-gray-800 mb-3 flex items-center gap-2">
                                <i class="fas fa-clock text-indigo-600"></i>
                                ความคืบหน้า
                            </h5>
                            <div class="space-y-3">
                                <!-- แจ้งปัญหา -->
                                <div class="flex items-center gap-3">
                                    <div class="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                                        <i class="fas fa-check text-green-600 text-xs"></i>
                                    </div>
                                    <div class="flex-1">
                                        <div class="flex items-center justify-between">
                                            <span class="text-sm font-medium text-gray-800">แจ้งปัญหา</span>
                                            <span class="text-xs text-green-600">${formatDate(record.created_at)}</span>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- กำลังดำเนินการ -->
                                <div class="flex items-center gap-3">
                                    <div class="w-6 h-6 ${record.status !== '🟠รอดำเนินการ' ? 'bg-blue-100' : 'bg-gray-200'} rounded-full flex items-center justify-center">
                                        <i class="fas ${record.status !== '🟠รอดำเนินการ' ? 'fa-check text-blue-600' : 'fa-clock text-gray-400'} text-xs"></i>
                                    </div>
                                    <div class="flex-1">
                                        <div class="flex items-center justify-between">
                                            <span class="text-sm font-medium ${record.status !== '🟠รอดำเนินการ' ? 'text-gray-800' : 'text-gray-400'}">
                                                ${record.status !== '🟠รอดำเนินการ' ? 'กำลังดำเนินการ' : 'รอดำเนินการ'}
                                            </span>
                                            ${record.status !== '🟠รอดำเนินการ' ? `
                                                <span class="text-xs text-blue-600">${formatDate(record.updated_at || record.created_at)}</span>
                                            ` : ''}
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- เสร็จสิ้น -->
                                <div class="flex items-center gap-3">
                                    <div class="w-6 h-6 ${record.status === '🟢จบงาน' ? 'bg-green-100' : 'bg-gray-200'} rounded-full flex items-center justify-center">
                                        <i class="fas ${record.status === '🟢จบงาน' ? 'fa-check text-green-600' : 'fa-clock text-gray-400'} text-xs"></i>
                                    </div>
                                    <div class="flex-1">
                                        <div class="flex items-center justify-between">
                                            <span class="text-sm font-medium ${record.status === '🟢จบงาน' ? 'text-gray-800' : 'text-gray-400'}">
                                                เสร็จสิ้น ${record.status === '🟢จบงาน' && record.accept_status ? '(รับทราบแล้ว)' : ''}
                                            </span>
                                            ${record.status === '🟢จบงาน' ? `
                                                <span class="text-xs text-green-600">${formatDate(record.updated_at || record.created_at)}</span>
                                            ` : ''}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- รูปภาพประกอบ - ปรับปรุงใหม่ -->
                        ${imageCount > 0 ? `
                            <div class="mb-6">
                                <h5 class="font-medium text-gray-800 mb-3 flex items-center gap-2">
                                    <i class="fas fa-images text-purple-600"></i>
                                    รูปภาพประกอบ (${imageCount} รูป)
                                </h5>
                                
                                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    ${record.pic_before ? `
                                        <div class="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                            <div class="aspect-w-16 aspect-h-12 bg-gray-100">
                                                <img src="${record.pic_before}" 
                                                     alt="รูปภาพแรก" 
                                                     class="w-full h-32 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                                     onclick="openImageModal('${record.pic_before}', 'รูปภาพแรก - งาน ${record.id}')"
                                                     loading="lazy">
                                            </div>
                                            <div class="p-3">
                                                <div class="flex items-center gap-2 mb-2">
                                                    <i class="fas fa-camera text-blue-500"></i>
                                                    <span class="text-sm font-medium text-gray-700">รูปภาพแรก</span>
                                                </div>
                                                <p class="text-xs text-gray-500">${formatDate(record.created_at)}</p>
                                                <div class="mt-2 flex gap-2">
                                                    <button onclick="event.stopPropagation(); openImageModal('${record.pic_before}', 'รูปภาพแรก - งาน ${record.id}')"
                                                            class="flex-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded transition-colors">
                                                        <i class="fas fa-search-plus mr-1"></i>ดูใหญ่
                                                    </button>
                                                    <button onclick="event.stopPropagation(); openImageInNewTab('${record.pic_before}', 'รูปภาพแรก')"
                                                            class="flex-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded transition-colors">
                                                        <i class="fas fa-external-link-alt mr-1"></i>แท็บใหม่
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ` : ''}
                                    
                                    ${record.pic_onsite ? `
                                        <div class="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                            <div class="aspect-w-16 aspect-h-12 bg-gray-100">
                                                <img src="${record.pic_onsite}" 
                                                     alt="รูปภาพหน้างาน" 
                                                     class="w-full h-32 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                                     onclick="openImageModal('${record.pic_onsite}', 'รูปภาพหน้างาน - งาน ${record.id}')"
                                                     loading="lazy">
                                            </div>
                                            <div class="p-3">
                                                <div class="flex items-center gap-2 mb-2">
                                                    <i class="fas fa-tools text-yellow-500"></i>
                                                    <span class="text-sm font-medium text-gray-700">รูปภาพหน้างาน</span>
                                                </div>
                                                <p class="text-xs text-gray-500">สำรวจหน้างาน</p>
                                                <div class="mt-2 flex gap-2">
                                                    <button onclick="event.stopPropagation(); openImageModal('${record.pic_onsite}', 'รูปภาพหน้างาน - งาน ${record.id}')"
                                                            class="flex-1 text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-700 px-2 py-1 rounded transition-colors">
                                                        <i class="fas fa-search-plus mr-1"></i>ดูใหญ่
                                                    </button>
                                                    <button onclick="event.stopPropagation(); openImageInNewTab('${record.pic_onsite}', 'รูปภาพหน้างาน')"
                                                            class="flex-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded transition-colors">
                                                        <i class="fas fa-external-link-alt mr-1"></i>แท็บใหม่
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ` : ''}
                                    
                                    ${record.pic_after ? `
                                        <div class="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                            <div class="aspect-w-16 aspect-h-12 bg-gray-100">
                                                <img src="${record.pic_after}" 
                                                     alt="รูปภาพเสร็จสิ้น" 
                                                     class="w-full h-32 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                                     onclick="openImageModal('${record.pic_after}', 'รูปภาพเสร็จสิ้น - งาน ${record.id}')"
                                                     loading="lazy">
                                            </div>
                                            <div class="p-3">
                                                <div class="flex items-center gap-2 mb-2">
                                                    <i class="fas fa-check-circle text-green-500"></i>
                                                    <span class="text-sm font-medium text-gray-700">รูปภาพเสร็จสิ้น</span>
                                                </div>
                                                <p class="text-xs text-gray-500">${record.date_admin || 'งานเสร็จสิ้น'}</p>
                                                <div class="mt-2 flex gap-2">
                                                    <button onclick="event.stopPropagation(); openImageModal('${record.pic_after}', 'รูปภาพเสร็จสิ้น - งาน ${record.id}')"
                                                            class="flex-1 text-xs bg-green-100 hover:bg-green-200 text-green-700 px-2 py-1 rounded transition-colors">
                                                        <i class="fas fa-search-plus mr-1"></i>ดูใหญ่
                                                    </button>
                                                    <button onclick="event.stopPropagation(); openImageInNewTab('${record.pic_after}', 'รูปภาพเสร็จสิ้น')"
                                                            class="flex-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded transition-colors">
                                                        <i class="fas fa-external-link-alt mr-1"></i>แท็บใหม่
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ` : ''}
                                </div>
                                
                                <!-- Quick Image Actions -->
                                <div class="mt-4 text-center">
                                    <p class="text-xs text-gray-500 mb-2">
                                        <i class="fas fa-info-circle mr-1"></i>
                                        คลิกที่รูปภาพเพื่อดูขนาดใหญ่ หรือใช้ปุ่มด้านล่างรูป
                                    </p>
                                </div>
                            </div>
                        ` : `
                            <div class="mb-6">
                                <h5 class="font-medium text-gray-800 mb-3 flex items-center gap-2">
                                    <i class="fas fa-images text-purple-600"></i>
                                    รูปภาพประกอบ
                                </h5>
                                <div class="text-center py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                                    <i class="fas fa-image text-3xl text-gray-300 mb-2"></i>
                                    <p class="text-gray-500 text-sm">ยังไม่มีรูปภาพประกอบ</p>
                                </div>
                            </div>
                        `}
                        
                        <!-- ข้อมูลเพิ่มเติม -->
                        <div class="mb-6">
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div class="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                                    <div class="flex items-center gap-2 mb-2">
                                        <i class="fas fa-clock text-indigo-600"></i>
                                        <span class="text-sm font-medium text-indigo-700">ระยะเวลาดำเนินการ</span>
                                    </div>
                                    <p class="font-semibold text-indigo-800">${calculateDuration(record.created_at, record.updated_at)}</p>
                                </div>
                                
                                <div class="bg-purple-50 border border-purple-200 rounded-lg p-4">
                                    <div class="flex items-center gap-2 mb-2">
                                        <i class="fas fa-user-shield text-purple-600"></i>
                                        <span class="text-sm font-medium text-purple-700">ผู้รับผิดชอบ</span>
                                    </div>
                                    <p class="font-semibold text-purple-800">${escapeHtml(record.assigned_to || 'ยังไม่กำหนด')}</p>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Action Buttons -->
                        ${canRate ? `
                            <div class="border-t border-gray-200 pt-6">
                                <div class="flex flex-col sm:flex-row gap-3">
                                    ${!isAccepted ? `
                                        <button onclick="acceptJob('${record.id}')" 
                                                class="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                                            <i class="fas fa-check-circle"></i>
                                            รับทราบและตรวจรับงาน
                                        </button>
                                    ` : `
                                        <div class="flex-1 bg-green-50 border border-green-200 px-4 py-3 rounded-lg">
                                            <div class="flex items-center justify-center gap-2 text-green-700">
                                                <i class="fas fa-check-circle"></i>
                                                <span class="font-medium">รับทราบงานแล้ว</span>
                                            </div>
                                        </div>
                                        
                                        <button onclick="rateJob('${record.id}', '${escapeQuotes(record.subject || '')}', '${escapeQuotes(record.location || '')}')" 
                                                class="flex-1 bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                                            <i class="fas fa-star"></i>
                                            ให้คะแนนการบริการ
                                        </button>
                                    `}
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        } catch (error) {
            console.error('Error rendering tracking record:', error, record);
        }
    });
    
    html += '</div>';
    
    resultsDiv.html(html).removeClass('hidden');
}

// เพิ่มฟังก์ชันสำหรับดูรูปภาพทั้งหมดของงาน
function viewAllImagesForJob(record) {
    const images = [];
    
    if (record.pic_before) {
        images.push({
            url: record.pic_before,
            title: 'รูปภาพแรก',
            description: `แจ้งเมื่อ: ${formatDate(record.created_at)}`,
            icon: 'fas fa-camera',
            color: 'blue'
        });
    }
    
    if (record.pic_onsite) {
        images.push({
            url: record.pic_onsite,
            title: 'รูปภาพหน้างาน',
            description: 'สำรวจหน้างาน',
            icon: 'fas fa-tools',
            color: 'yellow'
        });
    }
    
    if (record.pic_after) {
        images.push({
            url: record.pic_after,
            title: 'รูปภาพเสร็จสิ้น',
            description: record.date_admin || 'งานเสร็จสิ้น',
            icon: 'fas fa-check-circle',
            color: 'green'
        });
    }
    
    if (images.length === 0) {
        showAlert('info', 'ไม่มีรูปภาพ', 'งานนี้ยังไม่มีรูปภาพประกอบ');
        return;
    }
    
    // สร้าง carousel modal
    const carouselHtml = `
        <div class="image-carousel">
            ${images.map((img, index) => `
                <div class="text-center mb-4">
                    <div class="mb-3">
                        <img src="${img.url}" alt="${img.title}" class="max-w-full h-auto max-h-96 mx-auto rounded-lg shadow-lg">
                    </div>
                    <div class="flex items-center justify-center gap-2 mb-2">
                        <i class="${img.icon} text-${img.color}-500"></i>
                        <h4 class="font-semibold text-gray-800">${img.title}</h4>
                    </div>
                    <p class="text-sm text-gray-600">${img.description}</p>
                </div>
                ${index < images.length - 1 ? '<hr class="my-6">' : ''}
            `).join('')}
        </div>
    `;
    
    Swal.fire({
        title: `รูปภาพประกอบงาน ${record.id}`,
        html: carouselHtml,
        width: '90%',
        maxWidth: '800px',
        showCloseButton: true,
        showConfirmButton: false,
        customClass: {
            popup: 'image-carousel-popup'
        }
    });
}

// ปรับปรุงฟังก์ชัน searchTracking ให้แสดง loading
function searchTracking() {
    const tel = $('#trackingTel').val().trim();
    
    if (!tel) {
        showAlert('warning', 'กรุณากรอกเบอร์โทร');
        $('#trackingTel').focus();
        return;
    }
    
    // แสดง loading state
    $('#trackingResults').html(`
        <div class="flex flex-col items-center justify-center py-12">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
            <p class="text-gray-600 font-medium">กำลังค้นหาข้อมูล...</p>
            <p class="text-sm text-gray-500 mt-1">กรุณารอสักครู่</p>
        </div>
    `).removeClass('hidden');
    
    google.script.run
        .withSuccessHandler(handleTrackingSuccess)
        .withFailureHandler(handleTrackingError)
        .getTrackingData(tel);
}

// เพิ่ม CSS สำหรับ Image Carousel
$('<style>').prop('type', 'text/css').html(`
    .image-carousel-popup {
        background: white !important;
    }
    
    .image-carousel img {
        transition: transform 0.3s ease !important;
    }
    
    .image-carousel img:hover {
        transform: scale(1.02) !important;
    }
    
    /* Responsive adjustments for tracking */
    @media (max-width: 768px) {
        .image-carousel img {
            max-height: 250px !important;
        }
        
        #trackingModal .bg-white {
            max-width: 95vw !important;
            margin: 1rem !important;
        }
        
        .grid.grid-cols-1.sm\\:grid-cols-2.lg\\:grid-cols-3 {
           grid-template-columns: 1fr !important;
       }
       
       .tracking-card {
           margin-bottom: 1rem !important;
       }
       
       .tracking-image-grid {
           grid-template-columns: 1fr !important;
           gap: 0.75rem !important;
       }
       
       .tracking-image-item {
           border-radius: 0.5rem !important;
       }
       
       .tracking-image-item img {
           height: 120px !important;
       }
       
       .tracking-actions {
           flex-direction: column !important;
           gap: 0.5rem !important;
       }
       
       .tracking-actions button {
           width: 100% !important;
       }
   }
   
   /* Image loading placeholder */
   .image-loading {
       background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
       background-size: 200% 100%;
       animation: loading 1.5s infinite;
   }
   
   @keyframes loading {
       0% { background-position: 200% 0; }
       100% { background-position: -200% 0; }
   }
   
   /* Hover effects for tracking images */
   .tracking-image-hover {
       transition: all 0.3s ease !important;
   }
   
   .tracking-image-hover:hover {
       transform: translateY(-2px) !important;
       box-shadow: 0 8px 25px rgba(0,0,0,0.15) !important;
   }
   
   /* Status timeline improvements */
   .timeline-step {
       position: relative;
   }
   
   .timeline-step::after {
       content: '';
       position: absolute;
       left: 12px;
       top: 24px;
       width: 2px;
       height: calc(100% - 24px);
       background: #e5e7eb;
   }
   
   .timeline-step:last-child::after {
       display: none;
   }
   
   .timeline-step.completed::after {
       background: #10b981;
   }
`).appendTo('head');

// เพิ่มฟังก์ชันสำหรับ lazy loading รูปภาพ
function setupImageLazyLoading() {
   const imageObserver = new IntersectionObserver((entries, observer) => {
       entries.forEach(entry => {
           if (entry.isIntersecting) {
               const img = entry.target;
               const src = img.dataset.src;
               
               if (src) {
                   img.src = src;
                   img.classList.remove('image-loading');
                   img.classList.add('tracking-image-hover');
                   observer.unobserve(img);
               }
           }
       });
   });
   
   // Observer รูปภาพที่มี data-src
   document.querySelectorAll('img[data-src]').forEach(img => {
       img.classList.add('image-loading');
       imageObserver.observe(img);
   });
}

// ปรับปรุงฟังก์ชัน handleTrackingSuccess
function handleTrackingSuccess(result) {
   if (result.success) {
       displayTrackingResults(result.data);
       
       // Setup lazy loading หลังจากแสดงผล
       setTimeout(() => {
           setupImageLazyLoading();
       }, 100);
       
       // เพิ่ม smooth scroll ไปยังผลลัพธ์
       setTimeout(() => {
           $('#trackingResults')[0].scrollIntoView({ 
               behavior: 'smooth', 
               block: 'start' 
           });
       }, 200);
       
   } else {
       $('#trackingResults').html(`
           <div class="text-center py-12">
               <i class="fas fa-search text-6xl text-gray-300 mb-4"></i>
               <h3 class="text-lg font-medium text-gray-600 mb-2">ไม่พบข้อมูล</h3>
               <p class="text-gray-500 mb-4">${result.message || 'ไม่พบข้อมูลสำหรับเบอร์โทรนี้'}</p>
               <button onclick="$('#trackingTel').focus().select()" 
                       class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors">
                   <i class="fas fa-search mr-2"></i>ค้นหาใหม่
               </button>
           </div>
       `).removeClass('hidden');
   }
}

// เพิ่มฟังก์ชันสำหรับแชร์งาน
function shareJobInfo(record) {
   const shareText = `งาน ${record.id}
ประเภท: ${record.subject}
สถานที่: ${record.building} - ${record.location}
สถานะ: ${record.status}
วันที่แจ้ง: ${formatDate(record.created_at)}`;
   
   if (navigator.share) {
       navigator.share({
           title: `งาน ${record.id} - ${record.subject}`,
           text: shareText,
           url: window.location.href
       }).then(() => {
           showAlert('success', 'แชร์สำเร็จ');
       }).catch(err => {
           console.log('Share failed:', err);
           copyToClipboard(shareText);
       });
   } else {
       copyToClipboard(shareText);
   }
}

// เพิ่มฟังก์ชันสำหรับเปิดแผนที่ (ถ้ามีพิกัด)
function openLocationMap(building, location) {
   // สำหรับอนาคต - สามารถเพิ่มการเปิด Google Maps ได้
   const searchQuery = encodeURIComponent(`${building} ${location} โรงพยาบาล`);
   const mapUrl = `https://www.google.com/maps/search/${searchQuery}`;
   
   Swal.fire({
       title: 'เปิดแผนที่?',
       text: `ต้องการเปิดแผนที่สำหรับ ${building} - ${location}?`,
       icon: 'question',
       showCancelButton: true,
       confirmButtonText: 'เปิดแผนที่',
       cancelButtonText: 'ยกเลิก'
   }).then((result) => {
       if (result.isConfirmed) {
           window.open(mapUrl, '_blank');
       }
   });
}

// เพิ่มฟังก์ชันสำหรับพิมพ์ข้อมูลงาน
function printJobInfo(record) {
   const printContent = `
       <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px;">
           <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px;">
               <h1 style="color: #333; margin: 0;">รายละเอียดงาน</h1>
               <h2 style="color: #666; margin: 5px 0;">รหัสงาน: ${record.id}</h2>
           </div>
           
           <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
               <div>
                   <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 5px;">ข้อมูลพื้นฐาน</h3>
                   <p><strong>ประเภทปัญหา:</strong> ${record.subject}</p>
                   <p><strong>สถานะ:</strong> ${record.status}</p>
                   <p><strong>ความสำคัญ:</strong> ${record.priority || 'ปกติ'}</p>
                   <p><strong>เบอร์ติดต่อ:</strong> ${record.tel}</p>
               </div>
               
               <div>
                   <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 5px;">สถานที่</h3>
                   <p><strong>อาคาร:</strong> ${record.building}</p>
                   <p><strong>สถานที่:</strong> ${record.location}</p>
                   <p><strong>ผู้รับผิดชอบ:</strong> ${record.assigned_to || 'ยังไม่กำหนด'}</p>
               </div>
           </div>
           
           ${record.details ? `
               <div style="margin-bottom: 20px;">
                   <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 5px;">รายละเอียดปัญหา</h3>
                   <p style="white-space: pre-wrap; background: #f9f9f9; padding: 10px; border-radius: 5px;">${record.details}</p>
               </div>
           ` : ''}
           
           ${record.details_admin ? `
               <div style="margin-bottom: 20px;">
                   <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 5px;">ความคืบหน้าจากทีมงาน</h3>
                   <p style="white-space: pre-wrap; background: #e3f2fd; padding: 10px; border-radius: 5px;">${record.details_admin}</p>
               </div>
           ` : ''}
           
           <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
               <div>
                   <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 5px;">วันที่และเวลา</h3>
                   <p><strong>วันที่แจ้ง:</strong> ${formatDate(record.created_at)}</p>
                   ${record.updated_at && record.updated_at !== record.created_at ? `
                       <p><strong>อัพเดทล่าสุด:</strong> ${formatDate(record.updated_at)}</p>
                   ` : ''}
                   ${record.date_admin ? `
                       <p><strong>วันที่คาดว่าเสร็จ:</strong> ${record.date_admin}</p>
                   ` : ''}
               </div>
               
               <div>
                   <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 5px;">สถิติ</h3>
                   <p><strong>ระยะเวลาดำเนินการ:</strong> ${calculateDuration(record.created_at, record.updated_at)}</p>
                   <p><strong>สถานะการรับทราบ:</strong> ${record.accept_status || 'ยังไม่รับทราบ'}</p>
               </div>
           </div>
           
           <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px;">
               <p>พิมพ์เมื่อ: ${new Date().toLocaleString('th-TH')}</p>
               <p>ระบบจัดการงาน V5 KeabBAAN SCH</p>
           </div>
       </div>
   `;
   
   const printWindow = window.open('', '_blank');
   printWindow.document.write(`
       <!DOCTYPE html>
       <html>
       <head>
           <title>งาน ${record.id} - ${record.subject}</title>
           <meta charset="utf-8">
           <style>
               @media print {
                   body { margin: 0; }
                   .no-print { display: none; }
               }
           </style>
       </head>
       <body>
           ${printContent}
       </body>
       </html>
   `);
   printWindow.document.close();
   printWindow.print();
}

// เพิ่มฟังก์ชันค้นหาแบบ Advanced
function setupAdvancedSearch() {
   // เพิ่มปุ่ม Advanced Search
   const advancedSearchBtn = `
       <button onclick="toggleAdvancedSearch()" 
               class="text-sm text-indigo-600 hover:text-indigo-700 ml-2">
           <i class="fas fa-sliders-h mr-1"></i>ค้นหาขั้นสูง
       </button>
   `;
   
   $('#trackingTel').parent().append(advancedSearchBtn);
}

function toggleAdvancedSearch() {
   const advancedForm = $('#advancedSearchForm');
   
   if (advancedForm.length === 0) {
       // สร้างฟอร์มค้นหาขั้นสูง
       const advancedHtml = `
           <div id="advancedSearchForm" class="mt-4 p-4 bg-gray-50 rounded-lg border">
               <h4 class="font-medium text-gray-800 mb-3">
                   <i class="fas fa-search-plus mr-2"></i>ค้นหาขั้นสูง
               </h4>
               
               <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-1">รหัสงาน</label>
                       <input type="text" id="advancedJobId" placeholder="เช่น 001, 002"
                              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500">
                   </div>
                   
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-1">สถานะงาน</label>
                       <select id="advancedStatus" 
                               class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500">
                           <option value="">ทุกสถานะ</option>
                           <option value="🟠รอดำเนินการ">🟠 รอดำเนินการ</option>
                           <option value="🔵สำรวจหน้างาน/แก้ไข">🔵 กำลังดำเนินการ</option>
                           <option value="🟢จบงาน">🟢 เสร็จสิ้น</option>
                       </select>
                   </div>
                   
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-1">วันที่เริ่มต้น</label>
                       <input type="date" id="advancedDateFrom"
                              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500">
                   </div>
                   
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-1">วันที่สิ้นสุด</label>
                       <input type="date" id="advancedDateTo"
                              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500">
                   </div>
               </div>
               
               <div class="mt-4 flex gap-2">
                   <button onclick="performAdvancedSearch()" 
                           class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors">
                       <i class="fas fa-search mr-2"></i>ค้นหา
                   </button>
                   <button onclick="clearAdvancedSearch()" 
                           class="bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-2 rounded-lg transition-colors">
                       <i class="fas fa-times mr-2"></i>ล้าง
                   </button>
               </div>
           </div>
       `;
       
       $('#trackingTel').parent().after(advancedHtml);
   } else {
       advancedForm.slideToggle();
   }
}

function performAdvancedSearch() {
   // รวบรวมข้อมูลการค้นหา
   const searchData = {
       tel: $('#trackingTel').val().trim(),
       jobId: $('#advancedJobId').val().trim(),
       status: $('#advancedStatus').val(),
       dateFrom: $('#advancedDateFrom').val(),
       dateTo: $('#advancedDateTo').val()
   };
   
   // ตรวจสอบว่ามีเงื่อนไขการค้นหาอย่างน้อย 1 อย่าง
   if (!searchData.tel && !searchData.jobId && !searchData.status && !searchData.dateFrom) {
       showAlert('warning', 'กรุณาระบุเงื่อนไขการค้นหา', 'ใส่เบอร์โทร หรือรหัสงาน หรือเงื่อนไขอื่นๆ');
       return;
   }
   
   showLoading();
   
   // เรียกใช้ API สำหรับ advanced search (ต้องเพิ่มใน Google Apps Script)
   google.script.run
       .withSuccessHandler(handleTrackingSuccess)
       .withFailureHandler(handleTrackingError)
       .getAdvancedTrackingData(searchData);
}

function clearAdvancedSearch() {
   $('#advancedJobId').val('');
   $('#advancedStatus').val('');
   $('#advancedDateFrom').val('');
   $('#advancedDateTo').val('');
   $('#trackingTel').val('');
   $('#trackingResults').addClass('hidden').html('');
}

// เรียกใช้ setup เมื่อ modal เปิด
$(document).ready(function() {
   // Setup advanced search เมื่อเปิด tracking modal
   $('#trackingModal').on('shown', function() {
       if (!$('#advancedSearchSetup').length) {
           setupAdvancedSearch();
           $('body').append('<div id="advancedSearchSetup"></div>');
       }
   });
});

console.log('✅ Enhanced tracking system loaded with image popup and improved UI');
console.log('📋 Features added:');
console.log('   • Image popup with custom modal');
console.log('   • Improved card-based design');
console.log('   • Progress timeline visualization');
console.log('   • Image gallery with thumbnails');
console.log('   • Advanced search capabilities');
console.log('   • Print and share functionality');
console.log('   • Lazy loading for images');
console.log('   • Mobile-responsive design');

function handleTrackingSuccess(result) {
   hideLoading();
   
   if (result.success) {
       displayTrackingResults(result.data);
   } else {
       showAlert('error', 'ไม่พบข้อมูล', result.message || 'ไม่พบข้อมูลสำหรับเบอร์โทรนี้');
       $('#trackingResults').addClass('hidden').html('');
   }
}

function handleTrackingError(error) {
   hideLoading();
   console.error('Tracking error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการค้นหาข้อมูล');
}



</script>