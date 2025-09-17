<script>
function handleEditRecordSuccess(result) {
    hideLoading();
    
    if (result.success) {
        const record = result.data;
        
        // Populate form fields
        $('#editId').val(record.id);
        $('#editRecordId').text(record.id);
        $('#editStatus').val(record.status === '🟠รอดำเนินการ' ? '' : record.status);
        $('#editDetailsAdmin').val(record.details_admin || '');
        $('#editDateAdmin').val(record.date_admin || '');
        $('#editAssignedTo').text(currentSession ? currentSession.username : 'ระบบ');
        
        // Reset image
        resetEditImageUpload();
        
        // Show modal
        $('#editModal').removeClass('hidden').addClass('flex');
        document.body.style.overflow = 'hidden';
        
        // Focus first field
        setTimeout(() => {
            $('#editStatus').focus();
        }, 300);
        
    } else {
        showAlert('error', 'ไม่พบข้อมูล', result.message);
    }
}

function handleEditRecordError(error) {
   hideLoading();
   console.error('Edit record error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการดึงข้อมูล');
}

function closeEditModal() {
    $('#editModal').addClass('hidden').removeClass('flex');
    document.body.style.overflow = '';
    
    // Reset form
    $('#editForm')[0].reset();
    resetEditImageUpload();
}

// ฟังก์ชันสำหรับลบรูปภาพ
function removeEditImage() {
    resetEditImageUpload();
}

function submitEditForm() {
    const formData = {
        id: $('#editId').val(),
        status: $('#editStatus').val(),
        detailsAdmin: $('#editDetailsAdmin').val().trim(),
        dateAdmin: $('#editDateAdmin').val()
    };
    
    // Validation - ตรวจสอบข้อมูลที่จำเป็น
    if (!formData.status) {
        showAlert('warning', 'กรุณาเลือกสถานะ');
        $('#editStatus').addClass('form-error').focus();
        setTimeout(() => $('#editStatus').removeClass('form-error'), 3000);
        return;
    }
    
    if (!formData.detailsAdmin) {
        showAlert('warning', 'กรุณาระบุรายละเอียดการดำเนินงาน');
        $('#editDetailsAdmin').addClass('form-error').focus();
        setTimeout(() => $('#editDetailsAdmin').removeClass('form-error'), 3000);
        return;
    }
    
    // *** เพิ่มการบังคับแนบรูปภาพเมื่อเปลี่ยนสถานะ ***
    if (!currentEditImageData) {
        Swal.fire({
            icon: 'warning',
            title: 'จำเป็นต้องแนบรูปภาพ',
            html: `
                <div class="text-center">
                    <i class="fas fa-camera text-yellow-500 text-4xl mb-4"></i>
                    <p class="text-gray-700 mb-4">กรุณาแนบรูปภาพเพื่อแสดงความคืบหน้าของงาน</p>
                    <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                        <h5 class="font-medium text-blue-800 mb-2">คำแนะนำ:</h5>
                        <ul class="text-sm text-blue-700 text-left space-y-1">
                            <li>• <strong>สำรวจหน้างาน:</strong> แนบรูปสถานที่/ปัญหาที่พบ</li>
                            <li>• <strong>จบงาน:</strong> แนบรูปหลังแก้ไขเรียบร้อย</li>
                            <li>• รูปภาพจะช่วยในการตรวจสอบและติดตาม</li>
                        </ul>
                    </div>
                    <p class="text-gray-600 text-sm">กรุณาแนบรูปภาพก่อนดำเนินการต่อ</p>
                </div>
            `,
            confirmButtonText: 'ตกลง',
            confirmButtonColor: '#f59e0b',
            customClass: {
                popup: 'swal-wide'
            }
        });
        
        // Focus ไปที่ส่วนอัพโหลดรูป
        setTimeout(() => {
            $('#editImageFile').focus();
            // เลื่อนไปยังส่วนอัพโหลดรูป
            $('#editUploadArea')[0].scrollIntoView({ 
                behavior: 'smooth', 
                block: 'center' 
            });
            
            // เพิ่มเอฟเฟกต์ highlight
            $('#editUploadArea').addClass('border-yellow-400 bg-yellow-50');
            setTimeout(() => {
                $('#editUploadArea').removeClass('border-yellow-400 bg-yellow-50');
            }, 2000);
        }, 500);
        
        return;
    }
    
    // ตรวจสอบประเภทไฟล์รูปภาพ
    if (currentEditImageData && currentEditImageData.filetype) {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(currentEditImageData.filetype.toLowerCase())) {
            showAlert('error', 'ประเภทไฟล์ไม่ถูกต้อง', 'กรุณาเลือกไฟล์รูปภาพเท่านั้น (JPG, PNG, GIF, WebP)');
            return;
        }
    }
    
    // ตรวจสอบขนาดไฟล์ (ไม่เกิน 10MB)
    if (currentEditImageData && currentEditImageData.data) {
        const sizeInBytes = (currentEditImageData.data.length * 3) / 4; // คำนวณจาก base64
        const sizeInMB = sizeInBytes / (1024 * 1024);
        if (sizeInMB > 10) {
            showAlert('error', 'ไฟล์ขนาดใหญ่เกินไป', 'กรุณาเลือกไฟล์ที่มีขนาดไม่เกิน 10 MB');
            return;
        }
    }
    
    // เพิ่มข้อมูลรูปภาพ
    formData.imagedata = currentEditImageData.data;
    formData.filename = currentEditImageData.filename;
    formData.filetype = currentEditImageData.filetype;
    
    // แสดง confirmation ก่อนส่ง
    const statusText = $('#editStatus option:selected').text();
    Swal.fire({
        title: 'ยืนยันการอัพเดท',
        html: `
            <div class="text-left">
                <p class="mb-3"><strong>สถานะใหม่:</strong> ${statusText}</p>
                <p class="mb-3"><strong>รายละเอียด:</strong> ${formData.detailsAdmin}</p>
                ${formData.dateAdmin ? `<p class="mb-3"><strong>วันที่คาดว่าเสร็จ:</strong> ${formData.dateAdmin}</p>` : ''}
                <p class="mb-3"><strong>รูปภาพ:</strong> ${currentEditImageData.filename}</p>
                <div class="mt-4 p-3 bg-blue-50 rounded">
                    <p class="text-sm text-blue-800">
                        <i class="fas fa-info-circle mr-2"></i>
                        การอัพเดทจะส่งการแจ้งเตือนไปยังระบบและผู้เกี่ยวข้อง
                    </p>
                </div>
            </div>
        `,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: '<i class="fas fa-save mr-2"></i>ยืนยันการอัพเดท',
        cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
        reverseButtons: true
    }).then((result) => {
        if (result.isConfirmed) {
            // ดำเนินการส่งข้อมูล
            performUpdateSubmission(formData);
        }
    });
}

// แยกฟังก์ชันส่งข้อมูลจริงออกมา
function performUpdateSubmission(formData) {
    showLoading();
    
    // เพิ่มข้อมูลเสริม
    formData.updated_by = currentSession ? currentSession.username : 'ระบบ';
    formData.updated_at = new Date().toISOString();
    
    google.script.run
        .withSuccessHandler(handleEditSuccess)
        .withFailureHandler(handleEditError)
        .updateRecord(formData, currentSession.sessionId);
}

function resetEditImageUpload() {
    currentEditImageData = null;
    $('#editImageFile').val('');
    $('#editUploadArea').removeClass('hidden').html(`
        <div class="cursor-pointer p-6 text-center">
            <div class="mb-4">
                <i class="fas fa-cloud-upload-alt text-4xl text-gray-400"></i>
            </div>
            <p class="text-gray-600 font-medium mb-1">คลิกเพื่ออัพโหลดรูปภาพ <span class="text-red-500">*จำเป็น</span></p>
            <p class="text-sm text-gray-500">รองรับไฟล์ JPG, PNG, GIF, WebP (แนะนำขนาดไม่เกิน 5MB)</p>
            <div class="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p class="text-xs text-yellow-800">
                    <i class="fas fa-exclamation-triangle mr-1"></i>
                    <strong>จำเป็นต้องแนบรูปภาพ:</strong> เพื่อแสดงความคืบหน้าและใช้ในการตรวจสอบงาน
                </p>
            </div>
        </div>
    `);
    $('#editImagePreview').addClass('hidden');
    $('#editPreviewImg').attr('src', '');
    $('#editImageInfo').remove();
}

function handleEditSubmit(e) {
   e.preventDefault();
   
   const formData = {
       id: $('#editId').val(),
       status: $('#editStatus').val(),
       detailsAdmin: $('#editDetailsAdmin').val().trim(),
       dateAdmin: $('#editDateAdmin').val()
   };
   
   if (!formData.status) {
       showAlert('warning', 'กรุณาเลือกสถานะ');
       $('#editStatus').focus();
       return;
   }
   
   if (!currentEditImageData) {
       showAlert('warning', 'กรุณาแนบรูปภาพความคืบหน้า');
       return;
   }
   
   // Add image data
   formData.imagedata = currentEditImageData.data;
   formData.filename = currentEditImageData.filename;
   formData.filetype = currentEditImageData.filetype;
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleEditSuccess)
       .withFailureHandler(handleEditError)
       .updateRecord(formData, currentSession.sessionId);
}

// Success callback
function handleEditSuccess(result) {
    hideLoading();
    
    if (result.success) {
        closeEditModal();
        loadAdminData(); // รีเฟรชรายการงาน
        
        Swal.fire({
            icon: 'success',
            title: 'อัพเดทข้อมูลสำเร็จ!',
            html: `
                <div class="text-center">
                    <div class="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                        <p class="text-green-800 font-medium">
                            <i class="fas fa-check-circle mr-2"></i>
                            ข้อมูลงานได้รับการอัพเดทเรียบร้อยแล้ว
                        </p>
                    </div>
                    <div class="text-sm text-gray-600 space-y-1">
                        <p><i class="fas fa-bell mr-1"></i> ระบบได้ส่งการแจ้งเตือนแล้ว</p>
                        <p><i class="fas fa-image mr-1"></i> รูปภาพได้ถูกบันทึกเรียบร้อย</p>
                        <p><i class="fas fa-clock mr-1"></i> ข้อมูลจะอัพเดทในระบบติดตาม</p>
                    </div>
                </div>
            `,
            confirmButtonText: 'ตกลง',
            confirmButtonColor: '#10b981',
            timer: 5000,
            timerProgressBar: true
        });
    } else {
        showAlert('error', 'เกิดข้อผิดพลาด', result.message);
    }
}

function handleEditError(error) {
   hideLoading();
   console.error('Edit error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการอัพเดทข้อมูล');
}

// ===========================================
// DASHBOARD FUNCTIONS
// ===========================================

function loadDashboardData() {
   if (!currentSession) {
       showPublicSection();
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleDashboardDataSuccess)
       .withFailureHandler(handleDashboardDataError)
       .getDashboardData(currentSession.sessionId);
}

function handleDashboardDataSuccess(result) {
   hideLoading();
   
   if (result.success) {
       const data = result.data;
       
       // Update stats cards
       $('#dashTotalCount').text(data.stats.total);
       $('#dashAvgRating').text(data.ratingStats.average);
       $('#dashAvgResponse').text(data.responseTimeStats.average);
       
       const completionRate = data.stats.total > 0 ? 
           ((data.stats.completed / data.stats.total) * 100).toFixed(1) : 0;
       $('#dashCompletionRate').text(completionRate + '%');
       
       // Create charts
       createProblemTypesChart(data.problemTypes);
       createRatingChart(data.ratingStats.distribution);
       createMonthlyTrendsChart(data.monthlyStats);
       createBuildingStats(data.buildingStats);
       
   } else {
       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
   }
}

function handleDashboardDataError(error) {
   hideLoading();
   console.error('Dashboard data error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการโหลดข้อมูลแดชบอร์ด');
}

function createProblemTypesChart(problemTypes) {
   const ctx = document.getElementById('problemTypesChart');
   if (!ctx) return;
   
   // Destroy existing chart
   if (dashboardCharts.problemTypes) {
       dashboardCharts.problemTypes.destroy();
   }
   
   const labels = Object.keys(problemTypes);
   const data = Object.values(problemTypes);
   
   dashboardCharts.problemTypes = new Chart(ctx, {
       type: 'doughnut',
       data: {
           labels: labels,
           datasets: [{
               data: data,
               backgroundColor: [
                   '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', 
                   '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF', '#4BC0C0'
               ]
           }]
       },
       options: {
           responsive: true,
           maintainAspectRatio: false,
           plugins: {
               legend: {
                   position: 'bottom'
               }
           }
       }
   });
}

function createRatingChart(distribution) {
   const ctx = document.getElementById('ratingChart');
   if (!ctx) return;
   
   if (dashboardCharts.rating) {
       dashboardCharts.rating.destroy();
   }
   
   dashboardCharts.rating = new Chart(ctx, {
       type: 'bar',
       data: {
           labels: ['1 ดาว', '2 ดาว', '3 ดาว', '4 ดาว', '5 ดาว'],
           datasets: [{
               label: 'จำนวนคะแนน',
               data: [
                   distribution[1], distribution[2], distribution[3], 
                   distribution[4], distribution[5]
               ],
               backgroundColor: [
                   '#FF6384', '#FF9F40', '#FFCE56', '#4BC0C0', '#36A2EB'
               ]
           }]
       },
       options: {
           responsive: true,
           maintainAspectRatio: false,
           plugins: {
               legend: {
                   display: false
               }
           },
           scales: {
               y: {
                   beginAtZero: true
               }
           }
       }
   });
}

function createMonthlyTrendsChart(monthlyStats) {
   const ctx = document.getElementById('monthlyTrendsChart');
   if (!ctx) return;
   
   if (dashboardCharts.monthly) {
       dashboardCharts.monthly.destroy();
   }
   
   const months = Object.keys(monthlyStats);
   const totalData = months.map(month => monthlyStats[month].total);
   const completedData = months.map(month => monthlyStats[month].completed);
   
   dashboardCharts.monthly = new Chart(ctx, {
       type: 'line',
       data: {
           labels: months,
           datasets: [{
               label: 'งานทั้งหมด',
               data: totalData,
               borderColor: '#36A2EB',
               backgroundColor: 'rgba(54, 162, 235, 0.2)',
               tension: 0.4
           }, {
               label: 'งานเสร็จสิ้น',
               data: completedData,
               borderColor: '#4BC0C0',
               backgroundColor: 'rgba(75, 192, 192, 0.2)',
               tension: 0.4
           }]
       },
       options: {
           responsive: true,
           maintainAspectRatio: false,
           plugins: {
               legend: {
                   position: 'top'
               }
           },
           scales: {
               y: {
                   beginAtZero: true
               }
           }
       }
   });
}

function createBuildingStats(buildingStats) {
   const container = $('#buildingStatsContent');
   container.empty();
   
   if (Object.keys(buildingStats).length === 0) {
       container.html('<p class="text-center text-gray-500 py-8">ไม่มีข้อมูลสถิติตามอาคาร</p>');
       return;
   }
   
   let html = '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
   
   Object.keys(buildingStats).forEach(building => {
       const count = buildingStats[building];
       const percentage = count > 0 ? Math.round((count / Object.values(buildingStats).reduce((a, b) => a + b, 0)) * 100) : 0;
       
       html += `
           <div class="bg-gray-50 rounded-lg p-4">
               <div class="flex items-center justify-between mb-2">
                   <h4 class="font-medium text-gray-800">${building}</h4>
                   <span class="text-lg font-bold text-indigo-600">${count}</span>
               </div>
               <div class="w-full bg-gray-200 rounded-full h-2">
                   <div class="bg-indigo-600 h-2 rounded-full" style="width: ${percentage}%"></div>
               </div>
               <p class="text-xs text-gray-500 mt-1">${percentage}% ของงานทั้งหมด</p>
           </div>
       `;
   });
   
   html += '</div>';
   container.html(html);
}

// ===========================================
// REPORTS FUNCTIONS
// ===========================================

function generateReport() {
   if (!currentSession) {
       showAlert('error', 'กรุณาเข้าสู่ระบบ');
       return;
   }
   
   const reportType = $('#reportType').val();
   const dateFrom = $('#reportDateFrom').val();
   const dateTo = $('#reportDateTo').val();
   
   if (!dateFrom || !dateTo) {
       showAlert('warning', 'กรุณาระบุช่วงวันที่');
       return;
   }
   
   if (new Date(dateFrom) > new Date(dateTo)) {
       showAlert('warning', 'วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด');
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleReportSuccess)
       .withFailureHandler(handleReportError)
       .getReportData(reportType, dateFrom, dateTo, currentSession.sessionId);
}

function handleReportSuccess(result) {
   hideLoading();
   
   if (result.success) {
       displayReportResults(result.data, $('#reportType').val());
   } else {
       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
   }
}

function handleReportError(error) {
   hideLoading();
   console.error('Report error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการสร้างรายงาน');
}

function displayReportResults(data, reportType) {
   const container = $('#reportResults');
   
   try {
       let html = '';
       
       // Validate data
       if (!data) {
           throw new Error('No data received');
       }
       
       switch (reportType) {
           case 'summary':
               html = generateSummaryReportHTML(data);
               break;
           case 'performance':
               html = generatePerformanceReportHTML(data);
               break;
           case 'satisfaction':
               html = generateSatisfactionReportHTML(data);
               break;
           case 'location':
               html = generateLocationReportHTML(data);
               break;
           default:
               throw new Error('Invalid report type');
       }
       
       if (!html) {
           throw new Error('Failed to generate report HTML');
       }
       
       container.html(html).removeClass('hidden');
       
       // Smooth scroll to results
       container[0].scrollIntoView({ 
           behavior: 'smooth', 
           block: 'start' 
       });
       
       // Add fade-in animation
       container.hide().fadeIn(500);
       
   } catch (error) {
       console.error('Error displaying report results:', error);
       
       container.html(`
           <div class="bg-white rounded-xl p-8 border border-red-200 text-center">
               <div class="mb-4">
                   <i class="fas fa-exclamation-triangle text-red-500 text-4xl"></i>
               </div>
               <h3 class="text-lg font-medium text-red-600 mb-2">เกิดข้อผิดพลาดในการแสดงรายงาน</h3>
               <p class="text-gray-600 mb-4">ไม่สามารถแสดงผลรายงานได้ในขณะนี้</p>
               <button onclick="generateReport()" 
                       class="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors">
                   <i class="fas fa-retry mr-2"></i>ลองใหม่อีกครั้ง
               </button>
           </div>
       `).removeClass('hidden');
   }
}

// Initialize report dates when reports tab is shown
$(document).ready(function() {
   // Listen for tab changes
   $(document).on('click', '[data-tab="reports"]', function() {
       setTimeout(initializeReportDates, 100);
   });
});

// ===========================================
// IMPROVED REPORTS FUNCTIONS - ปรับปรุงใหม่
// ===========================================

function generateSummaryReportHTML(data) {
    return `
        <div class="space-y-6">
            <!-- Header -->
            <div class="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-6 text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="text-2xl font-bold mb-2">📊 รายงานสรุปภาพรวม</h3>
                        <p class="text-blue-100">ภาพรวมการทำงานของระบบ</p>
                    </div>
                    <button onclick="exportReport('summary')" 
                            class="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-all duration-200 backdrop-blur-sm">
                        <i class="fas fa-download mr-2"></i>ส่งออก Excel
                    </button>
                </div>
            </div>

            <!-- Stats Cards -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                    <div class="flex items-center">
                        <div class="p-3 bg-blue-100 rounded-full">
                            <i class="fas fa-tasks text-blue-600 text-xl"></i>
                        </div>
                        <div class="ml-4">
                            <h4 class="text-2xl font-bold text-gray-800">${data.total || 0}</h4>
                            <p class="text-gray-600 text-sm">งานทั้งหมด</p>
                        </div>
                    </div>
                </div>

                <div class="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                    <div class="flex items-center">
                        <div class="p-3 bg-green-100 rounded-full">
                            <i class="fas fa-check-circle text-green-600 text-xl"></i>
                        </div>
                        <div class="ml-4">
                            <h4 class="text-2xl font-bold text-green-600">${data.completed || 0}</h4>
                            <p class="text-gray-600 text-sm">เสร็จสิ้นแล้ว</p>
                        </div>
                    </div>
                    <div class="mt-2">
                        <div class="w-full bg-gray-200 rounded-full h-2">
                            <div class="bg-green-500 h-2 rounded-full" style="width: ${data.total > 0 ? ((data.completed / data.total) * 100).toFixed(1) : 0}%"></div>
                        </div>
                        <p class="text-xs text-gray-500 mt-1">${data.total > 0 ? ((data.completed / data.total) * 100).toFixed(1) : 0}% ของงานทั้งหมด</p>
                    </div>
                </div>

                <div class="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                    <div class="flex items-center">
                        <div class="p-3 bg-yellow-100 rounded-full">
                            <i class="fas fa-clock text-yellow-600 text-xl"></i>
                        </div>
                        <div class="ml-4">
                            <h4 class="text-2xl font-bold text-yellow-600">${data.inProgress || 0}</h4>
                            <p class="text-gray-600 text-sm">กำลังดำเนินการ</p>
                        </div>
                    </div>
                </div>

                <div class="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                    <div class="flex items-center">
                        <div class="p-3 bg-red-100 rounded-full">
                            <i class="fas fa-exclamation-circle text-red-600 text-xl"></i>
                        </div>
                        <div class="ml-4">
                            <h4 class="text-2xl font-bold text-red-600">${data.pending || 0}</h4>
                            <p class="text-gray-600 text-sm">รอดำเนินการ</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Performance Metrics -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div class="bg-white rounded-xl p-6 border border-gray-200">
                    <h4 class="text-lg font-semibold text-gray-800 mb-4">📈 ประสิทธิภาพ</h4>
                    <div class="space-y-4">
                        <div class="flex justify-between items-center">
                            <span class="text-gray-600">อัตราเสร็จสิ้น</span>
                            <span class="text-lg font-bold text-blue-600">${data.total > 0 ? ((data.completed / data.total) * 100).toFixed(1) : 0}%</span>
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-gray-600">เวลาตอบสนองเฉลี่ย</span>
                            <span class="text-lg font-bold text-green-600">${data.responseTime?.average || 0} ชม.</span>
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-gray-600">คะแนนความพึงพอใจ</span>
                            <span class="text-lg font-bold text-yellow-600">${data.averageRating || 0}/5 ⭐</span>
                        </div>
                    </div>
                </div>

                <div class="bg-white rounded-xl p-6 border border-gray-200">
                    <h4 class="text-lg font-semibold text-gray-800 mb-4">🎯 สถานะงาน</h4>
                    <div class="space-y-3">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center">
                                <div class="w-4 h-4 bg-green-500 rounded-full mr-3"></div>
                                <span class="text-gray-700">เสร็จสิ้น</span>
                            </div>
                            <span class="font-semibold">${data.completed || 0}</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <div class="flex items-center">
                                <div class="w-4 h-4 bg-yellow-500 rounded-full mr-3"></div>
                                <span class="text-gray-700">กำลังดำเนินการ</span>
                            </div>
                            <span class="font-semibold">${data.inProgress || 0}</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <div class="flex items-center">
                                <div class="w-4 h-4 bg-red-500 rounded-full mr-3"></div>
                                <span class="text-gray-700">รอดำเนินการ</span>
                            </div>
                            <span class="font-semibold">${data.pending || 0}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Recent Records -->
            ${data.records && data.records.length > 0 ? `
                <div class="bg-white rounded-xl p-6 border border-gray-200">
                    <h4 class="text-lg font-semibold text-gray-800 mb-4">📋 รายการล่าสุด (5 รายการ)</h4>
                    <div class="space-y-3">
                        ${data.records.slice(0, 5).map(record => `
                            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div class="flex-1">
                                    <p class="font-medium text-gray-800">${record.subject || 'ไม่ระบุ'}</p>
                                    <p class="text-sm text-gray-600">${record.building || ''} - ${record.location || ''}</p>
                                    <p class="text-xs text-gray-500">${formatDateTime(record.created_at)}</p>
                                </div>
                                <div class="text-right">
                                    <span class="inline-block px-2 py-1 text-xs rounded-full ${getStatusColor(record.status)}">
                                        ${record.status || 'ไม่ระบุ'}
                                    </span>
                                    <p class="text-xs text-gray-500 mt-1">รหัส: ${record.id || 'N/A'}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}

function generatePerformanceReportHTML(data) {
    return `
        <div class="space-y-6">
            <!-- Header -->
            <div class="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl p-6 text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="text-2xl font-bold mb-2">⚡ รายงานประสิทธิภาพการทำงาน</h3>
                        <p class="text-purple-100">วิเคราะห์ประสิทธิภาพการทำงานของทีม</p>
                    </div>
                    <button onclick="exportReport('performance')" 
                            class="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-all duration-200 backdrop-blur-sm">
                        <i class="fas fa-download mr-2"></i>ส่งออก Excel
                    </button>
                </div>
            </div>

            <!-- KPI Cards -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div class="bg-white rounded-xl p-6 border border-gray-200 text-center hover:shadow-lg transition-shadow">
                    <div class="p-4 bg-green-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <i class="fas fa-trophy text-green-600 text-2xl"></i>
                    </div>
                    <h4 class="text-3xl font-bold text-green-600 mb-2">${data.totalCompleted || 0}</h4>
                    <p class="text-gray-600">งานที่เสร็จสิ้น</p>
                </div>

                <div class="bg-white rounded-xl p-6 border border-gray-200 text-center hover:shadow-lg transition-shadow">
                    <div class="p-4 bg-blue-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <i class="fas fa-percentage text-blue-600 text-2xl"></i>
                    </div>
                    <h4 class="text-3xl font-bold text-blue-600 mb-2">${data.completionRate || 0}%</h4>
                    <p class="text-gray-600">อัตราเสร็จสิ้น</p>
                </div>

                <div class="bg-white rounded-xl p-6 border border-gray-200 text-center hover:shadow-lg transition-shadow">
                    <div class="p-4 bg-purple-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <i class="fas fa-clock text-purple-600 text-2xl"></i>
                    </div>
                    <h4 class="text-3xl font-bold text-purple-600 mb-2">${data.averageResponseTime || 0}</h4>
                    <p class="text-gray-600">เวลาตอบสนองเฉลี่ย (ชม.)</p>
                </div>
            </div>

            <!-- Performance by Problem Type -->
            ${data.typePerformance && Object.keys(data.typePerformance).length > 0 ? `
                <div class="bg-white rounded-xl p-6 border border-gray-200">
                    <h4 class="text-lg font-semibold text-gray-800 mb-6">📊 ประสิทธิภาพตามประเภทปัญหา</h4>
                    <div class="overflow-x-auto">
                        <table class="w-full">
                            <thead>
                                <tr class="border-b-2 border-gray-200">
                                    <th class="text-left py-3 px-4 font-semibold text-gray-700">ประเภทปัญหา</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">งานทั้งหมด</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">เสร็จสิ้น</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">อัตราเสร็จสิ้น</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">ประสิทธิภาพ</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${Object.keys(data.typePerformance).map(type => {
                                    const perf = data.typePerformance[type];
                                    const rate = perf.total > 0 ? ((perf.completed / perf.total) * 100).toFixed(1) : 0;
                                    const performanceLevel = rate >= 80 ? 'excellent' : rate >= 60 ? 'good' : rate >= 40 ? 'fair' : 'poor';
                                    
                                    return `
                                        <tr class="border-b border-gray-100 hover:bg-gray-50">
                                            <td class="py-4 px-4">
                                                <div class="font-medium text-gray-800">${type}</div>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <span class="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                                                    ${perf.total}
                                                </span>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <span class="inline-block bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                                                    ${perf.completed}
                                                </span>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <div class="flex items-center justify-center">
                                                    <div class="w-16 bg-gray-200 rounded-full h-2 mr-2">
                                                        <div class="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full" style="width: ${rate}%"></div>
                                                    </div>
                                                    <span class="text-sm font-medium">${rate}%</span>
                                                </div>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <span class="inline-block px-3 py-1 rounded-full text-sm font-medium ${getPerformanceColor(performanceLevel)}">
                                                    ${getPerformanceText(performanceLevel)}
                                                </span>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            ` : '<div class="bg-white rounded-xl p-6 border border-gray-200 text-center"><p class="text-gray-500">ไม่มีข้อมูลประสิทธิภาพ</p></div>'}
        </div>
    `;
}

function generateSatisfactionReportHTML(data) {
    return `
        <div class="space-y-6">
            <!-- Header -->
            <div class="bg-gradient-to-r from-yellow-500 to-orange-500 rounded-xl p-6 text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="text-2xl font-bold mb-2">😊 รายงานความพึงพอใจ</h3>
                        <p class="text-yellow-100">วิเคราะห์ความพึงพอใจของผู้ใช้งาน</p>
                    </div>
                    <button onclick="exportReport('satisfaction')" 
                            class="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-all duration-200 backdrop-blur-sm">
                        <i class="fas fa-download mr-2"></i>ส่งออก Excel
                    </button>
                </div>
            </div>

            <!-- Satisfaction Overview -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div class="bg-white rounded-xl p-6 border border-gray-200 text-center hover:shadow-lg transition-shadow">
                    <div class="p-4 bg-yellow-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <i class="fas fa-star text-yellow-600 text-2xl"></i>
                    </div>
                    <h4 class="text-3xl font-bold text-yellow-600 mb-2">${data.totalReviews || 0}</h4>
                    <p class="text-gray-600">จำนวนการให้คะแนน</p>
                </div>

                <div class="bg-white rounded-xl p-6 border border-gray-200 text-center hover:shadow-lg transition-shadow">
                    <div class="p-4 bg-green-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <i class="fas fa-trophy text-green-600 text-2xl"></i>
                    </div>
                    <h4 class="text-3xl font-bold text-green-600 mb-2">${data.averageRating || 0}/5</h4>
                    <p class="text-gray-600">คะแนนเฉลี่ย</p>
                    <div class="flex justify-center mt-2">
                        ${generateStarRating(data.averageRating || 0)}
                    </div>
                </div>

                <div class="bg-white rounded-xl p-6 border border-gray-200 text-center hover:shadow-lg transition-shadow">
                    <div class="p-4 bg-blue-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <i class="fas fa-heart text-blue-600 text-2xl"></i>
                    </div>
                    <h4 class="text-2xl font-bold text-blue-600 mb-2">${data.satisfaction || 'ไม่มีข้อมูล'}</h4>
                    <p class="text-gray-600">ระดับความพึงพอใจ</p>
                </div>
            </div>

            <!-- Rating Distribution -->
            ${data.ratingDistribution ? `
                <div class="bg-white rounded-xl p-6 border border-gray-200">
                    <h4 class="text-lg font-semibold text-gray-800 mb-6">📊 การกระจายคะแนน</h4>
                    <div class="space-y-4">
                        ${[5,4,3,2,1].map(star => {
                            const count = data.ratingDistribution[star] || 0;
                            const percentage = data.totalReviews > 0 ? ((count / data.totalReviews) * 100).toFixed(1) : 0;
                            return `
                                <div class="flex items-center">
                                    <div class="flex items-center w-16">
                                        <span class="text-sm font-medium mr-2">${star}</span>
                                        <i class="fas fa-star text-yellow-400"></i>
                                    </div>
                                    <div class="flex-1 mx-4">
                                        <div class="w-full bg-gray-200 rounded-full h-3">
                                            <div class="bg-gradient-to-r from-yellow-400 to-yellow-600 h-3 rounded-full transition-all duration-300" style="width: ${percentage}%"></div>
                                        </div>
                                    </div>
                                    <div class="w-20 text-right">
                                        <span class="text-sm font-medium">${count} คน</span>
                                        <div class="text-xs text-gray-500">(${percentage}%)</div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            ` : '<div class="bg-white rounded-xl p-6 border border-gray-200 text-center"><p class="text-gray-500">ยังไม่มีการให้คะแนน</p></div>'}
        </div>
    `;
}

function generateLocationReportHTML(data) {
    return `
        <div class="space-y-6">
            <!-- Header -->
            <div class="bg-gradient-to-r from-green-600 to-teal-600 rounded-xl p-6 text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="text-2xl font-bold mb-2">📍 รายงานสถิติตามสถานที่</h3>
                        <p class="text-green-100">สถิติการแจ้งปัญหาจำแนกตามสถานที่</p>
                    </div>
                    <button onclick="exportReport('location')" 
                            class="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-all duration-200 backdrop-blur-sm">
                        <i class="fas fa-download mr-2"></i>ส่งออก Excel
                    </button>
                </div>
            </div>

            <!-- Location Summary -->
            <div class="bg-white rounded-xl p-6 border border-gray-200">
                <div class="text-center">
                    <div class="p-4 bg-teal-100 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                        <i class="fas fa-map-marker-alt text-teal-600 text-3xl"></i>
                    </div>
                    <h4 class="text-4xl font-bold text-teal-600 mb-2">${data.totalLocations || 0}</h4>
                    <p class="text-gray-600 text-lg">สถานที่ที่มีการแจ้งปัญหา</p>
                </div>
            </div>

            <!-- Location Statistics Table -->
            ${data.locationStats && Object.keys(data.locationStats).length > 0 ? `
                <div class="bg-white rounded-xl p-6 border border-gray-200">
                    <h4 class="text-lg font-semibold text-gray-800 mb-6">📋 รายละเอียดตามสถานที่</h4>
                    <div class="overflow-x-auto">
                        <table class="w-full">
                            <thead>
                                <tr class="border-b-2 border-gray-200">
                                    <th class="text-left py-3 px-4 font-semibold text-gray-700">สถานที่</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">งานทั้งหมด</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">เสร็จสิ้น</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">กำลังดำเนินการ</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">รอดำเนินการ</th>
                                    <th class="text-center py-3 px-4 font-semibold text-gray-700">อัตราเสร็จสิ้น</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${Object.keys(data.locationStats).map(location => {
                                    const stats = data.locationStats[location];
                                    const completionRate = stats.total > 0 ? ((stats.completed / stats.total) * 100).toFixed(1) : 0;
                                    
                                    return `
                                        <tr class="border-b border-gray-100 hover:bg-gray-50">
                                            <td class="py-4 px-4">
                                                <div class="font-medium text-gray-800">${location}</div>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <span class="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                                                    ${stats.total}
                                                </span>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <span class="inline-block bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                                                    ${stats.completed}
                                                </span>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <span class="inline-block bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium">
                                                    ${stats.inProgress}
                                                </span>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <span class="inline-block bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
                                                    ${stats.pending}
                                                </span>
                                            </td>
                                            <td class="py-4 px-4 text-center">
                                                <div class="flex items-center justify-center">
                                                    <div class="w-16 bg-gray-200 rounded-full h-2 mr-2">
                                                        <div class="bg-gradient-to-r from-green-400 to-green-600 h-2 rounded-full" style="width: ${completionRate}%"></div>
                                                    </div>
                                                    <span class="text-sm font-medium">${completionRate}%</span>
                                                </div>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            ` : '<div class="bg-white rounded-xl p-6 border border-gray-200 text-center"><p class="text-gray-500">ไม่มีข้อมูลสถานที่</p></div>'}
        </div>
    `;
}

// Helper Functions
function getStatusColor(status) {
    switch (status) {
        case '🟢จบงาน': return 'bg-green-100 text-green-800';
        case '🔵สำรวจหน้างาน/แก้ไข': return 'bg-blue-100 text-blue-800';
        case '🟠รอดำเนินการ': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
}

function getPerformanceColor(level) {
    switch (level) {
        case 'excellent': return 'bg-green-100 text-green-800';
        case 'good': return 'bg-blue-100 text-blue-800';
        case 'fair': return 'bg-yellow-100 text-yellow-800';
        case 'poor': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
}

function getPerformanceText(level) {
   switch (level) {
       case 'excellent': return 'ดีเยี่ยม';
       case 'good': return 'ดี';
       case 'fair': return 'พอใช้';
       case 'poor': return 'ต้องปรับปรุง';
       default: return 'ไม่ระบุ';
   }
}

function generateStarRating(rating) {
   const fullStars = Math.floor(rating);
   const hasHalfStar = rating % 1 >= 0.5;
   const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
   
   let stars = '';
   
   // Full stars
   for (let i = 0; i < fullStars; i++) {
       stars += '<i class="fas fa-star text-yellow-400"></i>';
   }
   
   // Half star
   if (hasHalfStar) {
       stars += '<i class="fas fa-star-half-alt text-yellow-400"></i>';
   }
   
   // Empty stars
   for (let i = 0; i < emptyStars; i++) {
       stars += '<i class="far fa-star text-gray-300"></i>';
   }
   
   return stars;
}

function formatDateTime(dateString) {
   if (!dateString) return 'ไม่ระบุ';
   
   try {
       const date = new Date(dateString);
       const options = {
           year: 'numeric',
           month: 'short',
           day: 'numeric',
           hour: '2-digit',
           minute: '2-digit',
           timeZone: 'Asia/Bangkok'
       };
       return date.toLocaleDateString('th-TH', options);
   } catch (error) {
       return 'ไม่ระบุ';
   }
}


function exportReport(reportType) {
   if (!currentSession) {
       showAlert('error', 'กรุณาเข้าสู่ระบบ');
       return;
   }

   const reportTypeText = {
       'summary': 'สรุปภาพรวม',
       'performance': 'ประสิทธิภาพการทำงาน',
       'satisfaction': 'ความพึงพอใจ',
       'location': 'สถิติตามสถานที่'
   };

   Swal.fire({
       title: 'ส่งออกรายงาน',
       html: `
           <div class="text-left">
               <p class="mb-4">ต้องการส่งออกรายงาน<strong> ${reportTypeText[reportType]} </strong>?</p>
               <div class="bg-blue-50 p-4 rounded-lg">
                   <h4 class="font-medium text-blue-800 mb-2">รูปแบบไฟล์ที่รองรับ:</h4>
                   <ul class="text-sm text-blue-700 space-y-1">
                       <li>• Excel (.xlsx)</li>
                       <li>• PDF (.pdf)</li>
                       <li>• CSV (.csv)</li>
                   </ul>
               </div>
           </div>
       `,
       icon: 'question',
       showCancelButton: true,
       confirmButtonText: '<i class="fas fa-download mr-2"></i>ส่งออก Excel',
       cancelButtonText: 'ยกเลิก',
       showLoaderOnConfirm: true,
       preConfirm: () => {
           const dateFrom = $('#reportDateFrom').val();
           const dateTo = $('#reportDateTo').val();
           
           return new Promise((resolve) => {
               google.script.run
                   .withSuccessHandler(resolve)
                   .withFailureHandler(() => resolve({ success: false, message: 'เกิดข้อผิดพลาดในการส่งออกไฟล์' }))
                   .exportReportToExcel(reportType, dateFrom, dateTo, currentSession.sessionId);
           });
       },
       allowOutsideClick: () => !Swal.isLoading()
   }).then((result) => {
       if (result.isConfirmed) {
           if (result.value && result.value.success) {
               Swal.fire({
                   title: 'ส่งออกสำเร็จ!',
                   html: `
                       <div class="text-center">
                           <div class="mb-4">
                               <i class="fas fa-check-circle text-green-500 text-4xl"></i>
                           </div>
                           <p class="mb-4">รายงานถูกส่งออกเรียบร้อยแล้ว</p>
                           <a href="${result.value.downloadUrl}" 
                              class="inline-block bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors"
                              target="_blank">
                               <i class="fas fa-download mr-2"></i>ดาวน์โหลดไฟล์
                           </a>
                       </div>
                   `,
                   icon: 'success',
                   showConfirmButton: false,
                   timer: 5000
               });
           } else {
               Swal.fire('เกิดข้อผิดพลาด', result.value?.message || 'ไม่สามารถส่งออกรายงานได้', 'error');
           }
       }
   });
}
// ===========================================
// USER MANAGEMENT FUNCTIONS
// ===========================================

function loadUsersData() {
   if (!currentSession) {
       showPublicSection();
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleUsersDataSuccess)
       .withFailureHandler(handleUsersDataError)
       .getAllUsers(currentSession.sessionId);
}

function handleUsersDataSuccess(result) {
   hideLoading();
   
   if (result.success) {
       populateUsersTable(result.data);
   } else {
       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
       if (result.message.includes('ไม่มีสิทธิ์')) {
           $('#tabUsers').hide();
       }
   }
}

function handleUsersDataError(error) {
   hideLoading();
   console.error('Users data error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการโหลดข้อมูลผู้ใช้');
}

function populateUsersTable(users) {
   const tbody = $('#usersTableBody');
   tbody.empty();
   
   if (users.length === 0) {
       tbody.append(`
           <tr>
               <td colspan="7" class="px-6 py-8 text-center text-gray-500">
                   ไม่มีข้อมูลผู้ใช้
               </td>
           </tr>
       `);
       return;
   }
   
   users.forEach(user => {
       const permissionBadges = user.permissions.map(perm => {
           let badgeClass = 'permission-view';
           if (perm === 'all') badgeClass = 'permission-all';
           else if (perm.includes('manage')) badgeClass = 'permission-manage';
           
           return `<span class="permission-badge ${badgeClass}">${getPermissionLabel(perm)}</span>`;
       }).join(' ');
       
       tbody.append(`
           <tr class="hover:bg-gray-50">
               <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                   ${escapeHtml(user.username)}
               </td>
               <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                   ${escapeHtml(user.name)}
               </td>
               <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                   ${escapeHtml(user.role)}
               </td>
               <td class="px-6 py-4 text-sm text-gray-900">
                   ${permissionBadges}
               </td>
               <td class="px-6 py-4 whitespace-nowrap">
                   <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                       ${user.active ? 'ใช้งาน' : 'ปิดใช้งาน'}
                   </span>
               </td>
               <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                   ${formatDate(user.last_login) || 'ยังไม่เคยเข้าสู่ระบบ'}
               </td>
               <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                   <button onclick="editUser('${user.id}')" 
                           class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs mr-2 transition-colors">
                       <i class="fas fa-edit mr-1"></i>แก้ไข
                   </button>
                   <button onclick="deleteUser('${user.id}')" 
                           class="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-xs transition-colors">
                       <i class="fas fa-trash mr-1"></i>ลบ
                   </button>
               </td>
           </tr>
       `);
   });
}

function getPermissionLabel(permission) {
   const labels = {
       'all': 'ทั้งหมด',
       'view_all': 'ดูทั้งหมด',
       'update_records': 'แก้ไขงาน',
       'view_reports': 'รายงาน',
       'view_dashboard': 'แดชบอร์ด',
       'manage_users': 'จัดการผู้ใช้',
       'manage_config': 'ตั้งค่า'
   };
   return labels[permission] || permission;
}

function openAddUserModal() {
   $('#addUserModal').removeClass('hidden').addClass('flex');
   $('#newUsername').focus();
}

function closeAddUserModal() {
   $('#addUserModal').addClass('hidden').removeClass('flex');
   $('#addUserForm')[0].reset();
   $('.permission-checkbox').prop('checked', false);
}

function handleAddUser(e) {
   e.preventDefault();
   
   const permissions = [];
   $('.permission-checkbox:checked').each(function() {
       permissions.push($(this).val());
   });
   
   const userData = {
       username: $('#newUsername').val().trim(),
       password: $('#newPassword').val().trim(),
       name: $('#newName').val().trim(),
       role: $('#newRole').val(),
       permissions: permissions
   };
   
   if (!userData.username || !userData.password || !userData.name || !userData.role) {
       showAlert('warning', 'กรุณากรอกข้อมูลให้ครบถ้วน');
       return;
   }
   
   if (permissions.length === 0) {
       showAlert('warning', 'กรุณาเลือกสิทธิ์การใช้งานอย่างน้อย 1 รายการ');
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleAddUserSuccess)
       .withFailureHandler(handleAddUserError)
       .addUser(userData, currentSession.sessionId);
}

function handleAddUserSuccess(result) {
   hideLoading();
   
   if (result.success) {
       closeAddUserModal();
       loadUsersData();
       showAlert('success', 'เพิ่มผู้ใช้สำเร็จ');
   } else {
       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
   }
}

function handleAddUserError(error) {
   hideLoading();
   console.error('Add user error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการเพิ่มผู้ใช้');
}

function editUser(userId) {
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleGetUserSuccess)
       .withFailureHandler(handleGetUserError)
       .getUserById(userId, currentSession.sessionId);
}

function handleGetUserSuccess(result) {
   hideLoading();
   
   if (result.success) {
       const user = result.data;
       
       // เติมข้อมูลในฟอร์ม
       $('#editUserId').val(user.id);
       $('#editUsername').val(user.username);
       $('#editName').val(user.name);
       $('#editRole').val(user.role);
       
       // เช็คสิทธิ์
       $('.edit-permission-checkbox').prop('checked', false);
       if (user.permissions && Array.isArray(user.permissions)) {
           user.permissions.forEach(permission => {
               $(`.edit-permission-checkbox[value="${permission}"]`).prop('checked', true);
           });
       }
       
       // เปิด Modal
       $('#editUserModal').removeClass('hidden').addClass('flex');
       $('#editUsername').focus();
   } else {
       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
   }
}

function handleGetUserError(error) {
   hideLoading();
   console.error('Get user error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้');
}

function closeEditUserModal() {
   $('#editUserModal').addClass('hidden').removeClass('flex');
   $('#editUserForm')[0].reset();
   $('.edit-permission-checkbox').prop('checked', false);
}

function handleEditUser(e) {
   e.preventDefault();
   
   const permissions = [];
   $('.edit-permission-checkbox:checked').each(function() {
       permissions.push($(this).val());
   });
   
   const userData = {
       username: $('#editUsername').val().trim(),
       name: $('#editName').val().trim(),
       role: $('#editRole').val(),
       permissions: permissions
   };
   
   // เช็ครหัสผ่านใหม่
   const newPassword = $('#editPassword').val().trim();
   if (newPassword) {
       userData.password = newPassword;
   }
   
   if (!userData.username || !userData.name || !userData.role) {
       showAlert('warning', 'กรุณากรอกข้อมูลให้ครบถ้วน');
       return;
   }
   
   if (permissions.length === 0) {
       showAlert('warning', 'กรุณาเลือกสิทธิ์การใช้งานอย่างน้อย 1 รายการ');
       return;
   }
   
   const userId = $('#editUserId').val();
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleUpdateUserSuccess)
       .withFailureHandler(handleUpdateUserError)
       .updateUser(userId, userData, currentSession.sessionId);
}

function handleUpdateUserSuccess(result) {
   hideLoading();
   
   if (result.success) {
       closeEditUserModal();
       loadUsersData();
       showAlert('success', 'อัพเดทผู้ใช้สำเร็จ');
   } else {
       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
   }
}

function handleUpdateUserError(error) {
   hideLoading();
   console.error('Update user error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการอัพเดทผู้ใช้');
}

function deleteUser(userId) {
   Swal.fire({
       title: 'ยืนยันการลบ',
       text: 'คุณแน่ใจหรือไม่ที่ต้องการลบผู้ใช้นี้?',
       icon: 'warning',
       showCancelButton: true,
       confirmButtonColor: '#d33',
       cancelButtonColor: '#3085d6',
       confirmButtonText: 'ลบ',
       cancelButtonText: 'ยกเลิก'
   }).then((result) => {
       if (result.isConfirmed) {
           showLoading();
           
           google.script.run
               .withSuccessHandler((result) => {
                   hideLoading();
                   if (result.success) {
                       loadUsersData();
                       showAlert('success', 'ลบผู้ใช้สำเร็จ');
                   } else {
                       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
                   }
               })
               .withFailureHandler((error) => {
                   hideLoading();
                   console.error('Delete user error:', error);
                   showAlert('error', 'เกิดข้อผิดพลาดในการลบผู้ใช้');
               })
               .deleteUser(userId, currentSession.sessionId);
       }
   });
}


</script>