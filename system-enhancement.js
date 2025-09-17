<script>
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


function acceptJob(id) {
   if (!id) {
       showAlert('error', 'ไม่พบรหัสงาน');
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler((result) => {
           hideLoading();
           if (result.success) {
               showAlert('success', 'รับทราบงานสำเร็จ');
               searchTracking();
           } else {
               showAlert('error', 'เกิดข้อผิดพลาด', result.message);
           }
       })
       .withFailureHandler((error) => {
           hideLoading();
           console.error('Accept job error:', error);
           showAlert('error', 'เกิดข้อผิดพลาดในการรับทราบงาน');
       })
       .acceptResponse(id);
}

function rateJob(id, subject, location) {
   Swal.fire({
       title: 'ให้คะแนนการบริการ',
       html: `
           <div class="text-left">
               <p class="mb-4 text-gray-600 bg-gray-50 p-3 rounded">งาน: ${subject} - ${location}</p>
               <div class="mb-4">
                   <label class="block text-sm font-medium text-gray-700 mb-2">คะแนนความพึงพอใจ:</label>
                   <div class="flex justify-center space-x-1" id="ratingStars">
                       ${[1,2,3,4,5].map(i => `
                           <button type="button" onclick="setRating(${i})" 
                                   class="rating-star text-4xl text-gray-300 hover:text-yellow-400 transition-colors transform hover:scale-110" 
                                   data-rating="${i}" title="${['แย่มาก', 'แย่', 'ปานกลาง', 'ดี', 'ดีมาก'][i-1]}">
                               ⭐
                           </button>
                       `).join('')}
                   </div>
                   <input type="hidden" id="selectedRating" value="">
                   <p class="text-center text-sm text-gray-500 mt-2" id="ratingText">กรุณาเลือกคะแนน</p>
               </div>
               <div>
                   <label class="block text-sm font-medium text-gray-700 mb-2">ข้อเสนอแนะ/ติชม:</label>
                   <textarea id="ratingComment" rows="4" placeholder="แสดงความคิดเห็นเพิ่มเติม เช่น ความรวดเร็ว คุณภาพงาน การติดต่อสื่อสาร..." 
                             class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent resize-none"></textarea>
               </div>
           </div>
       `,
       showCancelButton: true,
       confirmButtonText: '<i class="fas fa-star mr-2"></i>ส่งคะแนน',
       cancelButtonText: 'ยกเลิก',
       confirmButtonColor: '#eab308',
       cancelButtonColor: '#6b7280',
       preConfirm: () => {
           const rating = $('#selectedRating').val();
           const comment = $('#ratingComment').val().trim();
           
           if (!rating) {
               Swal.showValidationMessage('กรุณาให้คะแนน');
               return false;
           }
           
           return { rating, comment };
       },
       allowOutsideClick: false
   }).then((result) => {
       if (result.isConfirmed) {
           submitRating(id, result.value.rating, subject, location, result.value.comment);
       }
   });
}

function setRating(rating) {
   $('#selectedRating').val(rating);
   $('.rating-star').removeClass('text-yellow-400').addClass('text-gray-300');
   
   const ratingTexts = ['แย่มาก', 'แย่', 'ปานกลาง', 'ดี', 'ดีมาก'];
   $('#ratingText').text(`คะแนน: ${rating}/5 (${ratingTexts[rating-1]})`);
   
   for (let i = 1; i <= rating; i++) {
       $(`.rating-star[data-rating="${i}"]`).removeClass('text-gray-300').addClass('text-yellow-400');
   }
}

function submitRating(id, rating, subject, location, comment) {
   showLoading();
   
   google.script.run
       .withSuccessHandler((result) => {
           hideLoading();
           if (result.success) {
               showAlert('success', 'ขอบคุณสำหรับการให้คะแนน!', 
                   'ความคิดเห็นของท่านมีค่ามากสำหรับการพัฒนาการบริการของเรา');
           } else {
               showAlert('error', 'เกิดข้อผิดพลาด', result.message);
           }
       })
       .withFailureHandler((error) => {
           hideLoading();
           console.error('Rating submission error:', error);
           showAlert('error', 'เกิดข้อผิดพลาดในการส่งคะแนน');
       })
       .saveRating(id, rating, subject, location, comment);
}

// ===========================================
// UTILITY FUNCTIONS
// ===========================================

function showLoading() {
    console.log('Showing loading...');
    
    // ซ่อน modal loading อื่นๆ ก่อน
    $('.modal').addClass('modal-loading-state');
    
    // แสดง main loading overlay
    $('#loadingOverlay').removeClass('hidden').addClass('flex');
    
    // ป้องกัน scroll
    document.body.style.overflow = 'hidden';
    
    // ป้องกัน interaction กับ elements อื่น
    $('body').addClass('loading-active');
    
    // ตั้งค่า auto-hide หลัง 30 วินาที (fallback)
    setTimeout(() => {
        if ($('#loadingOverlay').hasClass('flex')) {
            console.warn('Loading timeout - force hiding loading overlay');
            hideLoading();
        }
    }, 30000);
}

function hideLoading() {
    console.log('Hiding loading...');
    
    // ลบ loading overlay
    $('#loadingOverlay').addClass('hidden').removeClass('flex');
    
    // คืนค่า scroll
    document.body.style.overflow = '';
    
    // เปิด interaction กับ elements อื่น
    $('body').removeClass('loading-active');
    $('.modal').removeClass('modal-loading-state');
    
    // ล้าง timeout ถ้ามี
    if (window.loadingTimeout) {
        clearTimeout(window.loadingTimeout);
        window.loadingTimeout = null;
    }
}

function showAlert(type, title, text = '') {
   const icons = {
       success: 'success',
       error: 'error',
       warning: 'warning',
       info: 'info'
   };
   
   const config = {
       icon: icons[type] || 'info',
       title: title,
       confirmButtonColor: '#4F46E5',
       confirmButtonText: 'ตกลง'
   };
   
   if (text) {
       config.html = text;
   }
   
   Swal.fire(config);
}

function formatDate(dateString) {
   try {
       if (!dateString) return '-';
       
       const date = new Date(dateString);
       if (isNaN(date.getTime())) return dateString;
       
       return date.toLocaleDateString('th-TH', {
           year: 'numeric',
           month: 'short',
           day: 'numeric',
           hour: '2-digit',
           minute: '2-digit'
       });
   } catch (error) {
       console.error('Date formatting error:', error);
       return dateString || '-';
   }
}

function escapeHtml(text) {
   if (!text) return '';
   return String(text)
       .replace(/&/g, '&amp;')
       .replace(/</g, '&lt;')
       .replace(/>/g, '&gt;')
       .replace(/"/g, '&quot;')
       .replace(/'/g, '&#39;');
}

function escapeQuotes(text) {
   if (!text) return '';
   return String(text).replace(/'/g, "\\'").replace(/"/g, '\\"');
}

// ===========================================
// SESSION MANAGEMENT
// ===========================================

setInterval(() => {
   if (currentSession && currentSession.expiresAt <= Date.now()) {
       currentSession = null;
       localStorage.removeItem('adminSession');
       showPublicSection();
       showAlert('warning', 'Session หมดอายุ', 'กรุณาเข้าสู่ระบบใหม่');
       dispatchCustomEvent('sessionExpired', { reason: 'timeout' });
   }
}, 60000);

setInterval(() => {
   if (currentSession && $('#adminSection').is(':visible') && $('#recordsTab').is(':visible')) {
       loadAdminData();
   }
}, 5 * 60 * 1000);

setInterval(() => {
   if (currentSession && $('#adminSection').is(':visible') && $('#dashboardTab').is(':visible')) {
       loadDashboardData();
   }
}, 10 * 60 * 1000);

// ===========================================
// KEYBOARD SHORTCUTS - แก้ไขใหม่รวม Image Modal
// ===========================================

$(document).keydown(function(e) {
    // ESC Key (27) - ปิด Modal ต่างๆ ตาม Priority
    if (e.keyCode === 27) {
        // Priority 1: Image Modal (สูงสุด)
        if ($('#customImageModal').length > 0) {
            closeImageModal();
            return;
        }
        
        // Priority 2: Record Detail Modal
        if ($('#recordDetailModal').hasClass('flex')) {
            closeRecordDetailModal();
            return;
        }
        
        // Priority 3: Edit Modal
        if ($('#editModal').hasClass('flex')) {
            closeEditModal();
            return;
        }
        
        // Priority 4: Add User Modal
        if ($('#addUserModal').hasClass('flex')) {
            closeAddUserModal();
            return;
        }
        
        // Priority 5: Tracking Modal
        if ($('#trackingModal').hasClass('flex')) {
            closeTrackingModal();
            return;
        }
        
        // Priority 6: Admin Login Modal
        if ($('#adminLoginModal').hasClass('flex')) {
            closeAdminLogin();
            return;
        }
    }
    
    // Ctrl + Enter - Submit Forms
    if (e.ctrlKey && e.keyCode === 13) {
        // Report Form (Public)
        if ($('#reportForm').is(':visible') && !$('#reportForm').closest('#adminSection').length) {
            e.preventDefault();
            $('#reportForm').submit();
            return;
        }
        
        // Edit Form (Admin)
        if ($('#editForm').is(':visible') && $('#editModal').hasClass('flex')) {
            e.preventDefault();
            submitEditForm();
            return;
        }
        
        // Add User Form (Admin)
        if ($('#addUserForm').is(':visible') && $('#addUserModal').hasClass('flex')) {
            e.preventDefault();
            $('#addUserForm').submit();
            return;
        }
        
        // Config Form (Admin)
        if ($('#configForm').is(':visible') && $('#configTab').is(':visible')) {
            e.preventDefault();
            $('#configForm').submit();
            return;
        }
        
        // Admin Login Form
        if ($('#adminLoginForm').is(':visible') && $('#adminLoginModal').hasClass('flex')) {
            e.preventDefault();
            $('#adminLoginForm').submit();
            return;
        }
    }
    
    // Alt + T - Open Tracking Modal
    if (e.altKey && e.keyCode === 84) {
        e.preventDefault();
        if (!$('#trackingModal').hasClass('flex')) {
            openTrackingModal();
        }
        return;
    }
    
    // Alt + A - Toggle Admin Login/Logout
    if (e.altKey && e.keyCode === 65) {
        e.preventDefault();
        if (currentSession) {
            adminLogout();
        } else {
            openAdminLogin();
        }
        return;
    }
    
    // Alt + R - Refresh Data (Admin Only)
    if (e.altKey && e.keyCode === 82 && currentSession) {
        e.preventDefault();
        if ($('#recordsTab').is(':visible')) {
            loadAdminData();
        } else if ($('#dashboardTab').is(':visible')) {
            loadDashboardData();
        }
        return;
    }
    
    // Admin Section Shortcuts
    if (currentSession && $('#adminSection').is(':visible')) {
        // Alt + 1-5 - Switch Tabs
        if (e.altKey && e.keyCode >= 49 && e.keyCode <= 53) {
            e.preventDefault();
            const tabIndex = e.keyCode - 49; // 49 = '1', 50 = '2', etc.
            const tabs = ['records', 'dashboard', 'reports', 'users', 'config'];
            const availableTabs = tabs.filter(tab => {
                const tabElement = $(`#tab${tab.charAt(0).toUpperCase() + tab.slice(1)}`);
                return tabElement.is(':visible');
            });
            
            if (availableTabs[tabIndex]) {
                switchTab(availableTabs[tabIndex]);
            }
            return;
        }
        
        // Records Tab Shortcuts
        if ($('#recordsTab').is(':visible')) {
            // F3 - Focus Search Box
            if (e.keyCode === 114) {
                e.preventDefault();
                $('#searchBox').focus().select();
                return;
            }
            
            // Ctrl + F - Focus Search Box
            if (e.ctrlKey && e.keyCode === 70) {
                e.preventDefault();
                $('#searchBox').focus().select();
                return;
            }
            
            // Ctrl + Shift + F - Clear Filters
            if (e.ctrlKey && e.shiftKey && e.keyCode === 70) {
                e.preventDefault();
                clearFilters();
                return;
            }
            
            // Page Navigation
            // Ctrl + Left Arrow - Previous Page
            if (e.ctrlKey && e.keyCode === 37) {
                e.preventDefault();
                changePage(-1);
                return;
            }
            
            // Ctrl + Right Arrow - Next Page
            if (e.ctrlKey && e.keyCode === 39) {
                e.preventDefault();
                changePage(1);
                return;
            }
            
            // Ctrl + Home - First Page
            if (e.ctrlKey && e.keyCode === 36) {
                e.preventDefault();
                goToPage(1);
                return;
            }
            
            // Ctrl + End - Last Page
            if (e.ctrlKey && e.keyCode === 35) {
                e.preventDefault();
                const totalPages = Math.ceil(filteredRecordsData.length / recordsPerPage);
                if (totalPages > 0) {
                    goToPage(totalPages);
                }
                return;
            }
        }
        
        // Users Tab Shortcuts
        if ($('#usersTab').is(':visible')) {
            // Ctrl + N - Add New User
            if (e.ctrlKey && e.keyCode === 78) {
                e.preventDefault();
                openAddUserModal();
                return;
            }
        }
        
        // Reports Tab Shortcuts
        if ($('#reportsTab').is(':visible')) {
            // Ctrl + G - Generate Report
            if (e.ctrlKey && e.keyCode === 71) {
                e.preventDefault();
                generateReport();
                return;
            }
        }
    }
    
    // Global Shortcuts (ทำงานทุกหน้า)
    
    // F5 - Refresh Page (แต่ให้แสดง confirm ก่อน)
    if (e.keyCode === 116) {
        if (currentSession || $('#reportForm input, #reportForm textarea, #reportForm select').filter(function() {
            return $(this).val() !== '';
        }).length > 0) {
            e.preventDefault();
            Swal.fire({
                title: 'รีเฟรชหน้าเว็บ?',
                text: currentSession ? 'คุณจะต้องเข้าสู่ระบบใหม่' : 'ข้อมูลที่กรอกจะหายไป',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'รีเฟรช',
                cancelButtonText: 'ยกเลิก'
            }).then((result) => {
                if (result.isConfirmed) {
                    location.reload();
                }
            });
        }
        return;
    }
    
    // Ctrl + Shift + D - Toggle Debug Mode
    if (e.ctrlKey && e.shiftKey && e.keyCode === 68) {
        e.preventDefault();
        if (window.debugHelpers) {
            console.log('=== DEBUG MODE ACTIVATED ===');
            console.log('Available debug commands:', Object.keys(window.debugHelpers));
            console.log('Current session:', currentSession);
            console.log('Current records:', currentRecordsData.length);
            console.log('Filtered records:', filteredRecordsData.length);
            console.log('Current page:', currentPage);
            console.log('Records per page:', recordsPerPage);
            window.debugModeActive = !window.debugModeActive;
            showAlert('info', 'Debug Mode', `Debug mode ${window.debugModeActive ? 'เปิด' : 'ปิด'}`);
        }
        return;
    }
    
    // Ctrl + Shift + L - Quick Login (Development Only)
    if (e.ctrlKey && e.shiftKey && e.keyCode === 76 && !currentSession) {
        e.preventDefault();
        // Auto-fill admin credentials for development
        if (window.location.hostname === 'localhost' || window.location.hostname.includes('script.google.com')) {
            $('#adminUsername').val('admin');
            $('#adminPassword').val('admin123');
            if (!$('#adminLoginModal').hasClass('flex')) {
                openAdminLogin();
            }
            console.log('Quick login credentials filled (Development only)');
        }
        return;
    }
});

// ===========================================
// ADDITIONAL KEYBOARD HELPERS
// ===========================================

// Search Box Enhancements
$('#searchBox').keydown(function(e) {
    // Enter - Trigger Search Immediately
    if (e.keyCode === 13) {
        e.preventDefault();
        currentSearchTerm = $(this).val().trim();
        currentPage = 1;
        applyFiltersAndPagination();
    }
    
    // Escape - Clear Search
    if (e.keyCode === 27) {
        e.preventDefault();
        $(this).val('');
        currentSearchTerm = '';
        currentPage = 1;
        applyFiltersAndPagination();
        $(this).blur();
    }
});

// Status Filter Enhancements
$('#statusFilter').keydown(function(e) {
    // Escape - Reset Filter
    if (e.keyCode === 27) {
        e.preventDefault();
        $(this).val('');
        currentStatusFilter = '';
        currentPage = 1;
        applyFiltersAndPagination();
        $(this).blur();
    }
});

// Modal Form Enhancements
$('#adminLoginModal input').keydown(function(e) {
    if (e.keyCode === 13) { // Enter
        const currentInput = $(this);
        const allInputs = $('#adminLoginModal input:visible');
        const currentIndex = allInputs.index(currentInput);
        
        if (currentIndex < allInputs.length - 1) {
            // Move to next input
            allInputs.eq(currentIndex + 1).focus();
        } else {
            // Submit form
            $('#adminLoginForm').submit();
        }
    }
});

// Image Modal Specific Keys
$(document).on('keydown.customImageModal', function(e) {
    if ($('#customImageModal').length > 0) {
        switch(e.keyCode) {
            case 27: // ESC
                closeImageModal();
                break;
            case 13: // Enter
            case 32: // Space
                closeImageModal();
                break;
        }
    }
});

// ===========================================
// KEYBOARD SHORTCUTS HELP
// ===========================================

// Alt + H - Show Help
$(document).keydown(function(e) {
    if (e.altKey && e.keyCode === 72) { // Alt + H
        e.preventDefault();
        showKeyboardHelp();
    }
});

function showKeyboardHelp() {
    const helpContent = `
        <div class="text-left">
            <h4 class="font-bold mb-3">คีย์บอร์ดช็อตคัท</h4>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                    <h5 class="font-semibold mb-2 text-blue-600">ทั่วไป</h5>
                    <ul class="space-y-1">
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">ESC</kbd> ปิด Modal</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Ctrl+Enter</kbd> ส่งฟอร์ม</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Alt+T</kbd> เปิดการติดตาม</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Alt+N</kbd> แจ้งปัญหาใหม่</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Alt+H</kbd> กลับหน้าหลัก</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Alt+A</kbd> เข้า/ออกระบบ Admin</li>
                    </ul>
                </div>
                
                <div>
                    <h5 class="font-semibold mb-2 text-green-600">Admin</h5>
                    <ul class="space-y-1">
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Alt+1-5</kbd> เปลี่ยนแท็บ</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Alt+R</kbd> รีเฟรชข้อมูล</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">F3 / Ctrl+F</kbd> ค้นหา</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Ctrl+Shift+F</kbd> ล้างตัวกรอง</li>
                        <li><kbd class="bg-gray-200 px-2 py-1 rounded">Ctrl+←/→</kbd> เปลี่ยนหน้า</li>
                    </ul>
                </div>
            </div>
            
            <div class="mt-4 p-3 bg-blue-50 rounded-lg">
                <p class="text-sm text-blue-800">
                    <i class="fas fa-lightbulb mr-2"></i>
                    <strong>เคล็ดลับ:</strong> กด <kbd class="bg-blue-200 px-2 py-1 rounded">Alt+N</kbd> เพื่อแจ้งปัญหาใหม่อย่างรวดเร็ว
                </p>
            </div>
        </div>
    `;
    
    Swal.fire({
        title: 'คู่มือการใช้งาน',
        html: helpContent,
        width: '600px',
        showCloseButton: true,
        showConfirmButton: false,
        customClass: {
            popup: 'text-left'
        }
    });
}

// ===========================================
// ACCESSIBILITY IMPROVEMENTS
// ===========================================

// Focus Management
$(document).on('focusin', 'input, select, textarea, button', function() {
    if (window.debugModeActive) {
        console.log('Focus on:', this.tagName, this.id || this.name || this.className);
    }
});

// Tab Navigation Improvements
$('input, select, textarea').keydown(function(e) {
    if (e.keyCode === 9) { // Tab key
        // Custom tab behavior สำหรับฟอร์มเฉพาะ
        const form = $(this).closest('form');
        if (form.length > 0) {
            const formElements = form.find('input:visible, select:visible, textarea:visible, button:visible');
            const currentIndex = formElements.index(this);
            
            if (e.shiftKey) {
                // Shift+Tab (ย้อนกลับ)
                if (currentIndex === 0) {
                    e.preventDefault();
                    formElements.last().focus();
                }
            } else {
                // Tab (ไปข้างหน้า)
                if (currentIndex === formElements.length - 1) {
                    e.preventDefault();
                    formElements.first().focus();
                }
            }
        }
    }
});

console.log('✅ Enhanced keyboard shortcuts loaded with Image Modal support');
console.log('📋 Available shortcuts:');
console.log('   ESC: Close modals (Image Modal → Record Detail → Edit → etc.)');
console.log('   Alt+H: Show help');
console.log('   Alt+T: Open tracking');
console.log('   Alt+A: Toggle admin login');
console.log('   Ctrl+Enter: Submit forms');
console.log('   Alt+1-5: Switch admin tabs');
console.log('   F3/Ctrl+F: Focus search');
console.log('   Ctrl+←/→: Navigate pages');

// ===========================================
// ERROR HANDLING - ปรับปรุง
// ===========================================

window.onerror = function(msg, url, lineNo, columnNo, error) {
    // ไม่แสดง error สำหรับ Script error ที่ไม่สำคัญ
    if (msg === 'Script error.' && lineNo === 0 && columnNo === 0) {
        return true; // ซ่อน error นี้
    }
    
    console.error('Global error:', {
        message: msg,
        source: url,
        line: lineNo,
        column: columnNo,
        error: error
    });
    
    // ไม่แสดง alert สำหรับ error ที่ไม่สำคัญ
    if (msg.includes('Script error') || 
        msg.includes('Non-Error promise rejection') ||
        msg.includes('ResizeObserver loop limit exceeded')) {
        return true;
    }
    
    // แสดง error เฉพาะกรณีที่สำคัญ
    if (error && error.stack && !error.stack.includes('extensions')) {
        showAlert('error', 'เกิดข้อผิดพลาดไม่คาดคิด', 'กรุณารีเฟรชหน้าเว็บและลองใหม่อีกครั้ง');
    }
    
    return true;
};

window.addEventListener('unhandledrejection', function(event) {
    console.error('Unhandled promise rejection:', event.reason);
    event.preventDefault();
    
    // ไม่แสดง alert สำหรับ Promise rejection ที่ไม่สำคัญ
    if (event.reason && typeof event.reason === 'string' && 
        (event.reason.includes('Script error') || event.reason.includes('Extension'))) {
        return;
    }
});

// ฟังก์ชัน Safe Execute สำหรับการเรียกใช้ฟังก์ชันที่อาจมี error
function safeExecute(func, fallback = null) {
    try {
        return func();
    } catch (error) {
        console.warn('Safe execute caught error:', error);
        if (fallback && typeof fallback === 'function') {
            return fallback();
        }
        return null;
    }
}

// ===========================================
// PERFORMANCE MONITORING
// ===========================================

window.addEventListener('load', function() {
   const loadTime = performance.now();
   console.log(`Page loaded in ${loadTime.toFixed(2)}ms`);
   
   setTimeout(() => {
       hideLoading();
   }, 1000);
});

// ===========================================
// MOBILE OPTIMIZATIONS
// ===========================================

window.addEventListener('orientationchange', function() {
   setTimeout(() => {
       const modals = ['#adminLoginModal', '#editModal', '#trackingModal', '#addUserModal', '#recordDetailModal'];
       modals.forEach(modal => {
           if ($(modal).hasClass('flex')) {
               $(modal).scrollTop(0);
           }
       });
       
       if ($('#dashboardTab').is(':visible')) {
           Object.values(dashboardCharts).forEach(chart => {
               if (chart) {
                   chart.resize();
               }
           });
       }
   }, 100);
});

$('input[type="text"], input[type="tel"], input[type="email"], input[type="password"], textarea, select').attr('autocomplete', 'off');

// ===========================================
// ACCESSIBILITY IMPROVEMENTS
// ===========================================

$(document).ready(function() {
   $('button').each(function() {
       if (!$(this).attr('aria-label') && $(this).attr('title')) {
           $(this).attr('aria-label', $(this).attr('title'));
       }
   });
   
   $('.modal').on('shown', function() {
       $(this).find('input, button, select, textarea').first().focus();
   });
});

// ===========================================
// CUSTOM EVENT SYSTEM
// ===========================================

function dispatchCustomEvent(eventName, data = {}) {
   const event = new CustomEvent(eventName, { detail: data });
   document.dispatchEvent(event);
}

document.addEventListener('reportSubmitSuccess', function(e) {
   console.log('Report submitted successfully:', e.detail);
   localStorage.removeItem('reportFormData');
});

document.addEventListener('adminLoginSuccess', function(e) {
   console.log('Admin logged in:', e.detail);
});

document.addEventListener('sessionExpired', function(e) {
   console.log('Session expired:', e.detail);
   Object.values(dashboardCharts).forEach(chart => {
       if (chart) chart.destroy();
   });
   dashboardCharts = {};
});

// ===========================================
// FORM AUTO-SAVE
// ===========================================

$('#reportForm input, #reportForm select, #reportForm textarea').on('change input', function() {
   const formData = $('#reportForm').serializeArray();
   localStorage.setItem('reportFormData', JSON.stringify(formData));
});

function restoreFormData() {
   const savedFormData = localStorage.getItem('reportFormData');
   if (savedFormData) {
       try {
           const formData = JSON.parse(savedFormData);
           formData.forEach(field => {
               const element = $(`[name="${field.name}"]`);
               if (element.length > 0) {
                   element.val(field.value);
                   if (element.is('select')) {
                       element.trigger('change');
                   }
               }
           });
           console.log('Form data restored from localStorage');
       } catch (e) {
           console.warn('Failed to restore form data:', e);
           localStorage.removeItem('reportFormData');
       }
   }
}

$('#reportForm').on('reset', function() {
   localStorage.removeItem('reportFormData');
});

// ===========================================
// ADVANCED UTILITY FUNCTIONS
// ===========================================

function debounce(func, wait) {
   let timeout;
   return function executedFunction(...args) {
       const later = () => {
           clearTimeout(timeout);
           func(...args);
       };
       clearTimeout(timeout);
       timeout = setTimeout(later, wait);
   };
}

function throttle(func, limit) {
   let inThrottle;
   return function() {
       const args = arguments;
       const context = this;
       if (!inThrottle) {
           func.apply(context, args);
           inThrottle = true;
           setTimeout(() => inThrottle = false, limit);
       }
   };
}

// ===========================================
// FINAL INITIALIZATION
// ===========================================

$(document).ready(function() {
   console.log('All JavaScript modules loaded successfully');
   
   setTimeout(() => {
       restoreFormData();
   }, 1000);
   
   $('#trackingTel').on('input', debounce(function() {
       const value = $(this).val();
       if (value.length >= 10) {
           // Could implement auto-search here
       }
   }, 300));
   
   console.log('V5 KeabBAAN SCH System fully initialized with enhanced records management');
});

// ===========================================
// DEBUG HELPERS
// ===========================================

window.debugHelpers = {
   clearSession: () => {
       localStorage.removeItem('adminSession');
       currentSession = null;
       showPublicSection();
       console.log('Session cleared');
   },
   
   showSessionInfo: () => {
       console.log('Current session:', currentSession);
       console.log('Local storage:', localStorage.getItem('adminSession'));
   },
   
   testRecordsView: () => {
       if (!currentSession) {
           console.log('Need to login first');
           return;
       }
       loadAdminData();
   },
   
   switchToTab: (tabName) => {
       if (!currentSession) {
           console.log('Need to login first');
           return;
       }
       switchTab(tabName);
   },
   
   testPagination: () => {
       if (filteredRecordsData.length === 0) {
           console.log('No data to paginate');
           return;
       }
       
       console.log('Current page:', currentPage);
       console.log('Records per page:', recordsPerPage);
       console.log('Total records:', filteredRecordsData.length);
       console.log('Total pages:', Math.ceil(filteredRecordsData.length / recordsPerPage));
   },
   
   simulateSearch: (term) => {
       $('#searchBox').val(term).trigger('input');
       console.log('Search simulated with term:', term);
   },
   
   simulateFilter: (status) => {
       $('#statusFilter').val(status).trigger('change');
       console.log('Filter simulated with status:', status);
   },
   
   resetFilters: () => {
       clearFilters();
       console.log('Filters reset');
   },
   
   showCurrentRecords: () => {
       console.log('Current records data:', currentRecordsData.length);
       console.log('Filtered records data:', filteredRecordsData.length);
       console.log('Current page:', currentPage);
   },
   
   destroyCharts: () => {
       Object.values(dashboardCharts).forEach(chart => {
           if (chart) chart.destroy();
       });
       dashboardCharts = {};
       console.log('All charts destroyed');
   }
};

console.log('V5 KeabBAAN SCH System (Enhanced Records Management Version) loaded successfully');
console.log('Available debug commands:', Object.keys(window.debugHelpers));
console.log('Enhanced features:');
console.log('- Card-based records view with detailed information');
console.log('- Advanced search and filtering');
console.log('- Pagination with 20 records per page');
console.log('- Detailed record modal');
console.log('- Improved mobile responsiveness');
console.log('- Loading skeletons and better UX');


// ===========================================
// CONSOLE LOG FOR DEBUG
// ===========================================

console.log('=== V5 KeabBAAN SCH System Status ===');
console.log('✅ JavaScript loaded successfully');
console.log('✅ Error handling improved');
console.log('✅ Safe execution functions added');
console.log('✅ Enhanced records management ready');
console.log('==========================================');

// Test basic functions
setTimeout(() => {
    console.log('Testing basic functions...');
    console.log('- Location data available:', typeof locationData !== 'undefined');
    console.log('- jQuery loaded:', typeof $ !== 'undefined');
    console.log('- SweetAlert2 loaded:', typeof Swal !== 'undefined');
    console.log('- Chart.js loaded:', typeof Chart !== 'undefined');
}, 1000);

// ===========================================
// NAVIGATION FUNCTIONS - ใหม่
// ===========================================

function scrollToReportForm() {
    // เช็คว่าอยู่ในหน้า Admin หรือไม่
    if ($('#adminSection').is(':visible')) {
        // ถ้าอยู่ในหน้า Admin ให้แสดง modal ยืนยัน
        Swal.fire({
            title: 'ไปยังหน้าแจ้งปัญหา?',
            html: `
                <div class="text-center">
                    <i class="fas fa-question-circle text-blue-500 text-4xl mb-4"></i>
                    <p class="text-gray-700 mb-4">คุณต้องการไปยังหน้าแจ้งปัญหาหรือไม่?</p>
                    <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                        <p class="text-sm text-yellow-800">
                            <i class="fas fa-info-circle mr-2"></i>
                            <strong>หมายเหตุ:</strong> คุณจะยังคงอยู่ในระบบ Admin และสามารถกลับมาได้
                        </p>
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#10b981',
            cancelButtonColor: '#6b7280',
            confirmButtonText: '<i class="fas fa-arrow-right mr-2"></i>ไปหน้าแจ้งปัญหา',
            cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
            reverseButtons: true
        }).then((result) => {
            if (result.isConfirmed) {
                // ไปหน้าแจ้งปัญหาโดยไม่ logout
                switchToReportPageWithoutLogout();
            }
        });
    } else {
        // ถ้าอยู่ในหน้าหลักอยู่แล้ว ให้ scroll ไปที่ฟอร์มเลย
        scrollToFormWithAnimation();
    }
}

function switchToReportPageWithoutLogout() {
    // ซ่อนหน้า Admin แต่ไม่ logout
    $('#adminSection').addClass('hidden');
    $('#publicSection').removeClass('hidden');
    
    // ปรับปุ่มใน header แต่ไม่เปลี่ยน session
    updateHeaderForReportPage();
    
    // รอให้แสดงหน้าหลักแล้วค่อย scroll
    setTimeout(() => {
        scrollToFormWithAnimation();
        showAdminReturnOption();
    }, 300);
}

function updateHeaderForReportPage() {
    // แสดงปุ่มกลับไปหน้า Admin
    if (currentSession && $('#adminSection').hasClass('hidden')) {
        // เพิ่มปุ่มกลับ Admin ถ้ายังไม่มี
        if (!$('#returnToAdminBtn').length) {
            const returnBtn = `
                <button id="returnToAdminBtn" onclick="returnToAdminPanel()" 
                        class="bg-indigo-500 hover:bg-indigo-600 px-4 py-2 rounded-lg transition-all duration-200 flex items-center">
                    <i class="fas fa-arrow-left mr-2"></i>กลับ Admin
                </button>
            `;
            
            // แทรกปุ่มก่อนปุ่ม logout
            $('#logoutBtn').before(returnBtn);
        }
        
        // ซ่อนปุ่ม Admin Login และแสดงปุ่ม Logout + Return
        $('#adminBtn').addClass('hidden');
        $('#logoutBtn').removeClass('hidden');
        $('#returnToAdminBtn').removeClass('hidden');
    }
}

function returnToAdminPanel() {
    // กลับไปหน้า Admin โดยไม่ต้อง login ใหม่
    if (currentSession) {
        $('#publicSection').addClass('hidden');
        $('#adminSection').removeClass('hidden');
        
        // ซ่อนปุ่มกลับ Admin
        $('#returnToAdminBtn').addClass('hidden');
        
        // อัพเดท UI กลับเป็นแบบ Admin
        $('#currentUser').text(currentSession.username);
        $('#currentRole').text(currentSession.role);
        
        // รีเฟรชข้อมูลถ้าจำเป็น
        loadAdminData();
        
        // แสดงข้อความยืนยัน
        showAlert('success', 'กลับสู่หน้า Admin แล้ว', 'ยินดีต้อนรับกลับ ' + currentSession.username);
    } else {
        // ถ้าไม่มี session ให้ไปหน้า login
        showPublicSection();
        openAdminLogin();
    }
}

function showAdminReturnOption() {
    // แสดงข้อความแจ้งว่าสามารถกลับไปหน้า Admin ได้
    if (currentSession && !sessionStorage.getItem('adminReturnHintShown')) {
        const toast = $(`
            <div id="adminReturnToast" class="fixed top-20 right-4 bg-indigo-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transform translate-x-full transition-transform duration-300">
                <div class="flex items-center gap-3">
                    <i class="fas fa-info-circle text-xl"></i>
                    <div>
                        <p class="font-medium">คุณยังอยู่ในระบบ Admin</p>
                        <p class="text-sm opacity-90">กดปุ่ม "กลับ Admin" เพื่อกลับไปหน้าจัดการ</p>
                    </div>
                    <button onclick="closeAdminReturnToast()" class="ml-2 text-white/80 hover:text-white">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `);
        
        $('body').append(toast);
        
        // แสดง toast
        setTimeout(() => {
            $('#adminReturnToast').removeClass('translate-x-full');
        }, 500);
        
        // ซ่อนอัตโนมัติหลังจาก 6 วินาที
        setTimeout(() => {
            closeAdminReturnToast();
        }, 6000);
        
        // เก็บสถานะว่าแสดงแล้ว
        sessionStorage.setItem('adminReturnHintShown', 'true');
    }
}

function closeAdminReturnToast() {
    const toast = $('#adminReturnToast');
    if (toast.length) {
        toast.addClass('translate-x-full');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }
}

function scrollToFormWithAnimation() {
    const reportSection = $('#publicSection');
    const formElement = $('#reportForm');
    
    if (reportSection.length && formElement.length) {
        // เพิ่มเอฟเฟกต์ highlight
        highlightReportForm();
        
        // Smooth scroll ไปที่ฟอร์ม
        $('html, body').animate({
            scrollTop: reportSection.offset().top - 100
        }, 800, 'easeInOutQuad', function() {
            // Focus ที่ฟิลด์แรกหลังจาก scroll เสร็จ
            setTimeout(() => {
                $('#subject').focus();
            }, 200);
        });
        
        // แสดงข้อความต้อนรับสำหรับ Admin
        setTimeout(() => {
            if (currentSession) {
                showAdminWelcomeMessage();
            } else {
                showWelcomeMessage();
            }
        }, 1000);
    }
}

function showAdminWelcomeMessage() {
    // ข้อความพิเศษสำหรับ Admin
    if (!sessionStorage.getItem('adminWelcomeShown')) {
        const toast = $(`
            <div id="adminWelcomeToast" class="fixed top-4 right-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 transform translate-x-full transition-transform duration-300">
                <div class="flex items-center gap-3">
                    <i class="fas fa-user-shield text-xl"></i>
                    <div>
                        <p class="font-medium">สวัสดี Admin ${currentSession.username}!</p>
                        <p class="text-sm opacity-90">คุณสามารถแจ้งปัญหาได้เช่นเดียวกับผู้ใช้ทั่วไป</p>
                    </div>
                    <button onclick="closeAdminWelcomeToast()" class="ml-2 text-white/80 hover:text-white">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `);
        
        $('body').append(toast);
        
        // แสดง toast
        setTimeout(() => {
            $('#adminWelcomeToast').removeClass('translate-x-full');
        }, 100);
        
        // ซ่อนอัตโนมัติหลังจาก 5 วินาที
        setTimeout(() => {
            closeAdminWelcomeToast();
        }, 5000);
        
        // เก็บสถานะว่าแสดงแล้ว
        sessionStorage.setItem('adminWelcomeShown', 'true');
    }
}

function closeAdminWelcomeToast() {
    const toast = $('#adminWelcomeToast');
    if (toast.length) {
        toast.addClass('translate-x-full');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }
}

function highlightReportForm() {
    const formContainer = $('#publicSection .bg-white');
    
    // เพิ่มเอฟเฟกต์ glow
    formContainer.addClass('form-highlight');
    
    // ลบเอฟเฟกต์หลังจาก 3 วินาที
    setTimeout(() => {
        formContainer.removeClass('form-highlight');
    }, 3000);
}

function showWelcomeMessage() {
    // แสดงข้อความต้อนรับแบบไม่รบกวน
    if (!sessionStorage.getItem('welcomeShown')) {
        const toast = $(`
            <div id="welcomeToast" class="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transform translate-x-full transition-transform duration-300">
                <div class="flex items-center gap-3">
                    <i class="fas fa-hand-point-down text-xl"></i>
                    <div>
                        <p class="font-medium">ยินดีต้อนรับ!</p>
                        <p class="text-sm opacity-90">กรุณากรอกข้อมูลด้านล่างเพื่อแจ้งปัญหา</p>
                    </div>
                    <button onclick="closeWelcomeToast()" class="ml-2 text-white/80 hover:text-white">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `);
        
        $('body').append(toast);
        
        // แสดง toast
        setTimeout(() => {
            $('#welcomeToast').removeClass('translate-x-full');
        }, 100);
        
        // ซ่อนอัตโนมัติหลังจาก 5 วินาที
        setTimeout(() => {
            closeWelcomeToast();
        }, 5000);
        
        // เก็บสถานะว่าแสดงแล้ว
        sessionStorage.setItem('welcomeShown', 'true');
    }
}

function closeWelcomeToast() {
    const toast = $('#welcomeToast');
    if (toast.length) {
        toast.addClass('translate-x-full');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }
}

// เพิ่มฟังก์ชันสำหรับกลับไปหน้าหลัก
function goToHomePage() {
    if ($('#adminSection').is(':visible')) {
        showPublicSection();
    }
    
    // Scroll ไปด้านบน
    $('html, body').animate({
        scrollTop: 0
    }, 600);
}

// ปรับปรุงฟังก์ชัน showPublicSection เดิม
const originalShowPublicSection = showPublicSection;
showPublicSection = function() {
    originalShowPublicSection();
    
    // เพิ่มเอฟเฟกต์การเปลี่ยนหน้า
    $('#publicSection').hide().fadeIn(400);
    
    // รีเซ็ต welcome message
    sessionStorage.removeItem('welcomeShown');
};


</script>