<script>
// ===========================================
// CONFIG MANAGEMENT FUNCTIONS
// ===========================================

// เพิ่มฟังก์ชันใหม่สำหรับอัพเดทชื่อเว็บ
function updateAppTitle(appName) {
    if (appName && appName.trim()) {
        // อัพเดท title ในหน้าเว็บ
        document.title = appName;
        
        // อัพเดท h1 ในหน้าหลัก
        $('#mainTitle').text(appName);
        
        // อัพเดท ชื่อในแถบ Admin (ถ้ามี)
        $('#adminAppName').text(appName);
        
        console.log('App title updated to:', appName);
    }
}

// แก้ไขฟังก์ชัน loadSystemConfig ให้อัพเดทชื่อเว็บ
function loadSystemConfig() {
    if (!currentSession) {
        showAlert('warning', 'กรุณาเข้าสู่ระบบก่อน');
        return;
    }
    
    showLoading();
    
    google.script.run
        .withSuccessHandler(function(result) {
            handleConfigDataSuccess(result);
            // อัพเดทชื่อเว็บ
            if (result.success && result.data.app_name) {
                updateAppTitle(result.data.app_name);
            }
        })
        .withFailureHandler(handleConfigDataError)
        .getSystemConfig(currentSession.sessionId);
}

function handleConfigDataSuccess(result) {
   hideLoading();
   
   if (result.success) {
       const config = result.data;
       
       // Existing fields
       $('#configAppName').val(config.app_name || '');
       $('#configFolderId').val(config.folder_id || '');
       $('#configNotificationEnabled').prop('checked', config.notification_enabled || false);
       $('#configTelegramBotToken').val(config.telegram_bot_token || '');
       $('#configTelegramChatId').val(config.telegram_chat_id || '');
       $('#configEmailNotifications').prop('checked', config.email_notifications || false);
       $('#configEmailList').val(config.email_list || '');
       $('#configWorkHours').val(config.work_hours || '');
       $('#configSessionTimeout').val(config.session_timeout ? config.session_timeout / (60 * 1000) : 120);
       $('#configAutoAssign').prop('checked', config.auto_assign || false);
       $('#configMaintenanceMode').prop('checked', config.maintenance_mode || false);
       
       // เพิ่ม LINE OA settings
       $('#configLineEnabled').prop('checked', config.line_enabled || false);
       $('#configLineToken').val(config.line_token || '');
       $('#configLineUserIds').val(config.line_user_ids || '');
       $('#configLineWebhook').val(config.line_webhook || '');
       
   } else {
       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
       if (result.message.includes('ไม่มีสิทธิ์')) {
           $('#tabConfig').hide();
       }
   }
}

function handleConfigDataError(error) {
   hideLoading();
   console.error('Config data error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการโหลดการตั้งค่า');
}
function handleConfigSubmit(e) {
   e.preventDefault();
   
   const configData = {
       // Existing fields
       app_name: $('#configAppName').val().trim(),
       folder_id: $('#configFolderId').val().trim(),
       notification_enabled: $('#configNotificationEnabled').is(':checked'),
       telegram_bot_token: $('#configTelegramBotToken').val().trim(),
       telegram_chat_id: $('#configTelegramChatId').val().trim(),
       email_notifications: $('#configEmailNotifications').is(':checked'),
       email_list: $('#configEmailList').val().trim(),
       work_hours: $('#configWorkHours').val().trim(),
       session_timeout: parseInt($('#configSessionTimeout').val()) * 60 * 1000,
       auto_assign: $('#configAutoAssign').is(':checked'),
       maintenance_mode: $('#configMaintenanceMode').is(':checked'),
       
       // เพิ่ม LINE OA fields
       line_enabled: $('#configLineEnabled').is(':checked'),
       line_token: $('#configLineToken').val().trim(),
       line_user_ids: $('#configLineUserIds').val().trim(),
       line_webhook: $('#configLineWebhook').val().trim()
   };
   
   // Validation
   if (!configData.app_name) {
       showAlert('warning', 'กรุณากรอกชื่อแอปพลิเคชัน');
       $('#configAppName').focus();
       return;
   }
   
   if (configData.notification_enabled && (!configData.telegram_bot_token || !configData.telegram_chat_id)) {
       showAlert('warning', 'กรุณากรอกข้อมูล Telegram Bot Token และ Chat ID');
       return;
   }
   
   // เพิ่ม validation สำหรับ LINE
   if (configData.line_enabled && (!configData.line_token || !configData.line_user_ids)) {
       showAlert('warning', 'กรุณากรอกข้อมูล LINE Token และ User IDs');
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleConfigUpdateSuccess)
       .withFailureHandler(handleConfigUpdateError)
       .updateSystemConfig(configData, currentSession.sessionId);
}

function handleConfigUpdateSuccess(result) {
    hideLoading();
    
    if (result.success) {
        showAlert('success', 'บันทึกการตั้งค่าสำเร็จ');
        
        // อัพเดทชื่อเว็บทันที
        const appName = $('#configAppName').val().trim();
        if (appName) {
            updateAppTitle(appName);
        }
        
        // โหลดการตั้งค่าใหม่
        loadSystemConfig();
    } else {
        showAlert('error', 'เกิดข้อผิดพลาด', result.message);
    }
}

// เพิ่มฟังก์ชันโหลดการตั้งค่าเริ่มต้น
function loadInitialConfig() {
    google.script.run
        .withSuccessHandler(function(result) {
            if (result.success && result.data.app_name) {
                updateAppTitle(result.data.app_name);
            }
        })
        .withFailureHandler(function(error) {
            console.log('Cannot load initial config:', error);
        })
        .getSystemConfigPublic(); // ฟังก์ชันใหม่ที่ไม่ต้องการ session
}

function handleConfigUpdateError(error) {
   hideLoading();
   console.error('Config update error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการบันทึกการตั้งค่า');
}

// ===========================================
// PERMISSION MANAGEMENT
// ===========================================

function checkTabPermissions() {
   if (!currentSession || !currentSession.permissions) {
       return;
   }
   
   const permissions = currentSession.permissions;
   
   if (!permissions.includes('all') && !permissions.includes('view_dashboard')) {
       $('#tabDashboard').hide();
   } else {
       $('#tabDashboard').show();
   }
   
   if (!permissions.includes('all') && !permissions.includes('view_reports')) {
       $('#tabReports').hide();
   } else {
       $('#tabReports').show();
   }
   
   if (!permissions.includes('all') && !permissions.includes('manage_users')) {
       $('#tabUsers').hide();
   } else {
       $('#tabUsers').show();
   }
   
   if (!permissions.includes('all') && !permissions.includes('manage_config')) {
       $('#tabConfig').hide();
   } else {
       $('#tabConfig').show();
   }
   
   if (!permissions.includes('all') && 
       !permissions.includes('view_dashboard') && 
       !permissions.includes('view_reports') && 
       !permissions.includes('manage_users') && 
       !permissions.includes('manage_config')) {
       switchTab('records');
   }
}

// ===========================================
// LOCATION DROPDOWNS
// ===========================================

function initializeLocationDropdowns() {
   console.log('Initializing location dropdowns...');
   console.log('locationData type:', typeof locationData);
   console.log('locationData:', locationData);
   
   if (typeof locationData === 'undefined' || locationData === null) {
       console.error('locationData is undefined or null');
       loadLocationData();
       return;
   }
   
   let dataArray = locationData;
   if (typeof locationData === 'string') {
       try {
           dataArray = JSON.parse(locationData);
       } catch (e) {
           console.error('Failed to parse locationData:', e);
           loadLocationData();
           return;
       }
   }
   
   if (typeof dataArray === 'object' && !Array.isArray(dataArray) && dataArray !== null) {
       dataArray = Object.values(dataArray);
   }
   
   if (!Array.isArray(dataArray) || dataArray.length === 0) {
       console.warn('locationData is not a valid array or empty, loading from server...');
       loadLocationData();
       return;
   }
   
   console.log('Location data loaded successfully:', dataArray.length, 'items');
   setupLocationDropdowns(dataArray);
}

function setupLocationDropdowns(data) {
   try {
       console.log('Setting up dropdowns with data:', data);
       
       if (!data) {
           console.error('Data is null or undefined');
           data = getDefaultLocationData();
       }
       
       if (!Array.isArray(data)) {
           console.error('Data is not an array:', typeof data);
           data = getDefaultLocationData();
       }
       
       if (data.length === 0) {
           console.error('Data array is empty');
           data = getDefaultLocationData();
       }
       
       const validData = data.filter((item, index) => {
           if (!item) {
               console.log(`Item ${index} is null/undefined:`, item);
               return false;
           }
           
           if (Array.isArray(item)) {
               if (item.length < 2) {
                   console.log(`Item ${index} array too short:`, item);
                   return false;
               }
               
               const building = item[0];
               const location = item[1];
               
               if (!building || !location) {
                   console.log(`Item ${index} has empty values:`, item);
                   return false;
               }
               
               if (typeof building !== 'string' || typeof location !== 'string') {
                   console.log(`Item ${index} has non-string values:`, item);
                   return false;
               }
               
               if (building.trim() === '' || location.trim() === '') {
                   console.log(`Item ${index} has empty strings:`, item);
                   return false;
               }
               
               return true;
           }
           
           if (typeof item === 'object') {
               if (item.hasOwnProperty('0') && item.hasOwnProperty('1')) {
                   return item[0] && item[1] && 
                          typeof item[0] === 'string' && 
                          typeof item[1] === 'string' &&
                          item[0].trim() !== '' && 
                          item[1].trim() !== '';
               }
           }
           
           console.log(`Item ${index} invalid format:`, item);
           return false;
       });
       
       console.log('Valid data count:', validData.length);
       
       if (validData.length === 0) {
           console.error('No valid location data found, using default data');
           setupLocationDropdowns(getDefaultLocationData());
           return;
       }
       
       const buildings = [...new Set(validData.map(item => {
           const building = Array.isArray(item) ? item[0] : item['0'];
           return building ? building.toString().trim() : '';
       }).filter(b => b !== ''))];
       
       console.log('Buildings found:', buildings);
       
       if (buildings.length === 0) {
           console.error('No buildings found');
           setupLocationDropdowns(getDefaultLocationData());
           return;
       }
       
       const buildingSelect = $('#building');
       buildingSelect.html('<option value="">เลือกอาคาร</option>');
       
       buildings.forEach(building => {
           buildingSelect.append(`<option value="${building}">${building}</option>`);
       });
       
       $('#building').off('change').on('change', function() {
           const selectedBuilding = $(this).val();
           const locationSelect = $('#location');
           locationSelect.html('<option value="">เลือกสถานที่</option>');
           
           if (selectedBuilding) {
               const locations = validData.filter(item => {
                   const building = Array.isArray(item) ? item[0] : item['0'];
                   return building && building.toString().trim() === selectedBuilding;
               });
               
               locations.forEach(location => {
                   const locationName = Array.isArray(location) ? location[1] : location['1'];
                   if (locationName && locationName.toString().trim() !== '') {
                       const name = locationName.toString().trim();
                       locationSelect.append(`<option value="${name}">${name}</option>`);
                   }
               });
               
               if (locations.length === 1) {
                   const locationName = Array.isArray(locations[0]) ? locations[0][1] : locations[0]['1'];
                   locationSelect.val(locationName.toString().trim());
               }
           }
       });
       
       console.log('Location dropdowns initialized successfully');
       
   } catch (error) {
       console.error('Error setting up location dropdowns:', error);
       showAlert('error', 'เกิดข้อผิดพลาดในการตั้งค่าข้อมูลสถานที่');
       if (data !== getDefaultLocationData()) {
           console.log('Falling back to default data');
           setupLocationDropdowns(getDefaultLocationData());
       }
   }
}

function loadLocationData() {
   console.log('Loading location data from server...');
   showLoading();
   
   google.script.run
       .withSuccessHandler(function(data) {
           hideLoading();
           console.log('Location data received from server:', data);
           
           if (data) {
               setupLocationDropdowns(data);
           } else {
               console.error('No data received from server');
               showAlert('error', 'ไม่ได้รับข้อมูลจากเซิร์ฟเวอร์');
               setupLocationDropdowns(getDefaultLocationData());
           }
       })
       .withFailureHandler(function(error) {
           hideLoading();
           console.error('Failed to load location data from server:', error);
           showAlert('error', 'เกิดข้อผิดพลาดในการโหลดข้อมูลจากเซิร์ฟเวอร์');
           setupLocationDropdowns(getDefaultLocationData());
       })
       .getLocationDropdownData();
}

function getDefaultLocationData() {
   return [
       ['อาคาร A ชั้น 1', 'ห้องฉุกเฉิน'],
       ['อาคาร A ชั้น 1', 'ARI โซน A'],
       ['อาคาร A ชั้น 1', 'เวชระเบียนอาคาร A'],
       ['อาคาร A ชั้น 1', 'แผนกรังสี'],
       ['อาคาร A ชั้น 1', 'ห้องน้ำชั้น 1'],
       ['อาคาร B ชั้น 1', 'แผนก ARI อายุรกรรม'],
       ['อาคาร B ชั้น 1', 'แผนกอายุรกรรม'],
       ['อาคาร B ชั้น 1', 'แผนกศัลยกรรมกระดูกและข้อ'],
       ['อาคารพลาซา ชั้น 1', 'ร้านค้าชั้น 1'],
       ['อาคารพลาซา ชั้น 1', 'ห้องน้ำชั้น 1'],
       ['นอกอาคาร', 'ทางเดิน'],
       ['นอกอาคาร', 'ทางเดินรถ'],
       ['นอกอาคาร', 'ลานจอดรถ']
   ];
}

// ===========================================
// IMAGE HANDLING
// ===========================================

function handleMultipleImageUpload(input) {
   const files = Array.from(input.files);
   
   // จำกัดจำนวนรูป 1-2 รูปเท่านั้น
   if (files.length > 2) {
       showAlert('warning', 'จำนวนรูปเกินกำหนด', 'สามารถอัพโหลดได้สูงสุด 2 รูปเท่านั้น');
       input.value = '';
       return;
   }
   
   // ประมวลผลรูปหลายรูป
   processMultipleImages(files);
}

// เพิ่มฟังก์ชัน GPS ใหม่
function getCurrentLocation() {
   showLoading();
   
   if (!navigator.geolocation) {
       hideLoading();
       showAlert('error', 'เบราว์เซอร์ไม่รองรับ GPS', 'กรุณาใช้เบราว์เซอร์ที่รองรับการหาตำแหน่ง');
       return;
   }
   
   navigator.geolocation.getCurrentPosition(
       function(position) {
           hideLoading();
           const lat = position.coords.latitude;
           const lng = position.coords.longitude;
           
           $('#latitude').val(lat);
           $('#longitude').val(lng);
           $('#coordinatesText').text(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
           $('#locationDisplay').removeClass('hidden');
           
           showAlert('success', 'ได้ตำแหน่งแล้ว', `พิกัด: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
       },
       function(error) {
           hideLoading();
           let message = 'ไม่สามารถหาตำแหน่งได้';
           if (error.code === 1) message = 'กรุณาอนุญาตการเข้าถึงตำแหน่ง';
           if (error.code === 2) message = 'ไม่สามารถหาตำแหน่งได้';
           if (error.code === 3) message = 'หมดเวลาในการหาตำแหน่ง';
           
           showAlert('error', 'เกิดข้อผิดพลาด', message);
       },
       {
           enableHighAccuracy: true,
           timeout: 10000,
           maximumAge: 60000
       }
   );
}

// เพิ่มฟังก์ชัน updateCommunityOptions
function updateCommunityOptions() {
   const selectedZone = $('#zone').val();
   const communitySelect = $('#community');
   
   communitySelect.html('<option value="">เลือกชุมชน</option>');
   
   if (!selectedZone) return;
   
   // ข้อมูลชุมชนตามเขต
   const communityData = {
       '1': ['ชุมชนสามัคคี 1', 'ชุมชนเจริญกิจ 1', 'ชุมชนสุขใจ 1'],
       '2': ['ชุมชนสามัคคี 2', 'ชุมชนเจริญกิจ 2', 'ชุมชนสุขใจ 2'], 
       '3': ['ชุมชนสามัคคี 3', 'ชุมชนเจริญกิจ 3', 'ชุมชนสุขใจ 3']
   };
   
   if (communityData[selectedZone]) {
       communityData[selectedZone].forEach(community => {
           communitySelect.append(`<option value="${community}">${community}</option>`);
       });
   }
}

// เพิ่มฟังก์ชันสร้าง PDF รายงาน
function generatePrintReport() {
   const recordId = $('#printRecordSelect').val();
   
   if (!recordId) {
       showAlert('warning', 'กรุณาเลือกรายการ', 'เลือกรายการที่ต้องการพิมพ์');
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handlePrintSuccess)
       .withFailureHandler(handlePrintError)
       .generatePDFReport(recordId, currentSession.sessionId);
}

function handlePrintSuccess(result) {
   hideLoading();
   
   if (result.success) {
       // เปิด PDF ในแท็บใหม่
       window.open(result.pdfUrl, '_blank');
       closePrintReportModal();
       showAlert('success', 'สร้างรายงานสำเร็จ', 'รายงานถูกสร้างเป็น PDF แล้ว');
   } else {
       showAlert('error', 'ไม่สามารถสร้างรายงานได้', result.message);
   }
}

function processImage(file) {
   try {
       const reader = new FileReader();
       reader.onload = function(e) {
           currentImageData = {
               data: e.target.result.split(',')[1],
               filename: file.name,
               filetype: file.type
           };
           
           $('#previewImg').attr('src', e.target.result);
           $('#uploadArea').addClass('hidden');
           $('#imagePreview').removeClass('hidden');
           
           hideLoading();
           showAlert('success', 'อัพโหลดรูปภาพสำเร็จ');
       };
       
       reader.onerror = function() {
           hideLoading();
           showAlert('error', 'เกิดข้อผิดพลาดในการอ่านไฟล์รูปภาพ');
       };
       
       reader.readAsDataURL(file);
   } catch (error) {
       hideLoading();
       console.error('Process image error:', error);
       showAlert('error', 'เกิดข้อผิดพลาดในการประมวลผลรูปภาพ');
   }
}

function removeImage() {
   currentImageData = null;
   $('#imageFile').val('');
   $('#uploadArea').removeClass('hidden');
   $('#imagePreview').addClass('hidden');
   $('#previewImg').attr('src', '');
}

function handleEditImageUpload(input) {
    const file = input.files[0];
    if (!file) return;
    
    // Validation - ตรวจสอบประเภทไฟล์
    if (!file.type.startsWith('image/')) {
        showAlert('error', 'ไฟล์ไม่ถูกต้อง', 'กรุณาเลือกไฟล์รูปภาพเท่านั้น (JPG, PNG, GIF, WebP)');
        input.value = '';
        return;
    }
    
    // ตรวจสอบขนาดไฟล์
    if (file.size > 10 * 1024 * 1024) { // 10MB
        showAlert('error', 'ไฟล์ขนาดใหญ่เกินไป', 'กรุณาเลือกไฟล์ที่มีขนาดไม่เกิน 10MB');
        input.value = '';
        return;
    }
    
    // แสดงข้อความการประมวลผล
    $('#editUploadArea').html(`
        <div class="flex items-center justify-center py-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mr-3"></div>
            <span class="text-gray-600">กำลังประมวลผลรูปภาพ...</span>
        </div>
    `);
    
    // ประมวลผลรูปภาพ
    if (file.size > 500000) { // 500KB - บีบอัด
        new Compressor(file, {
            quality: 0.8,
            maxWidth: 1200,
            maxHeight: 1200,
            convertSize: 1000000,
            success(result) {
                processEditImage(result);
            },
            error(err) {
                console.error('Compression error:', err);
                showAlert('error', 'เกิดข้อผิดพลาดในการบีบอัดรูปภาพ', 'กรุณาลองใหม่อีกครั้ง');
                resetEditImageUpload();
            }
        });
    } else {
        processEditImage(file);
    }
}

function processEditImage(file) {
    try {
        const reader = new FileReader();
        reader.onload = function(e) {
            currentEditImageData = {
                data: e.target.result.split(',')[1],
                filename: file.name,
                filetype: file.type,
                size: file.size
            };
            
            // อัพเดท UI
            $('#editPreviewImg').attr('src', e.target.result);
            $('#editUploadArea').addClass('hidden');
            $('#editImagePreview').removeClass('hidden');
            
            // เพิ่มข้อมูลไฟล์
            if (!$('#editImageInfo').length) {
                $('#editImagePreview').append(`
                    <div id="editImageInfo" class="mt-2 text-xs text-gray-600 text-center">
                        <p>ไฟล์: ${file.name}</p>
                        <p>ขนาด: ${(file.size / 1024).toFixed(1)} KB</p>
                        <p>ประเภท: ${file.type}</p>
                    </div>
                `);
            }
            
            // แสดงข้อความสำเร็จ
            showAlert('success', 'อัพโหลดรูปภาพสำเร็จ', 'รูปภาพพร้อมสำหรับการส่งข้อมูล');
            
            // ลบ highlight effect ถ้ามี
            $('#editUploadArea').removeClass('border-yellow-400 bg-yellow-50');
        };
        
        reader.onerror = function() {
            showAlert('error', 'เกิดข้อผิดพลาดในการอ่านไฟล์รูปภาพ');
            resetEditImageUpload();
        };
        
        reader.readAsDataURL(file);
    } catch (error) {
        console.error('Process edit image error:', error);
        showAlert('error', 'เกิดข้อผิดพลาดในการประมวลผลรูปภาพ');
        resetEditImageUpload();
    }
}

// ===========================================
// FORM HANDLING
// ===========================================

// แก้ไขฟังก์ชัน handleReportSubmit
function handleReportSubmit(e) {
   e.preventDefault();
   
   const formData = {
       name: $('#name').val().trim(),
       tel: $('#tel').val().trim(),
       zone: $('#zone').val(),
       community: $('#community').val() || '', // ไม่บังคับ
       details: $('#details').val().trim(),
       latitude: $('#latitude').val() || null,
       longitude: $('#longitude').val() || null
   };
   
   // ตรวจสอบข้อมูลที่จำเป็น
   if (!formData.name) {
       showAlert('warning', 'กรุณากรอกชื่อผู้แจ้ง');
       $('#name').focus();
       return;
   }
   
   if (!formData.tel) {
       showAlert('warning', 'กรุณากรอกเบอร์โทรติดต่อ');
       $('#tel').focus(); 
       return;
   }
   
   if (!formData.zone) {
       showAlert('warning', 'กรุณาเลือกเขต');
       $('#zone').focus();
       return;
   }
   
   // ตรวจสอบรูปภาพ (1-2 รูป)
   if (!currentImageDataArray || currentImageDataArray.length === 0) {
       showAlert('warning', 'กรุณาแนบรูปภาพประกอบ');
       return;
   }
   
   if (currentImageDataArray.length > 2) {
       showAlert('warning', 'รูปภาพเกินกำหนด', 'สามารถแนบได้สูงสุด 2 รูปเท่านั้น');
       return;
   }
   
   submitReport(formData);
}

// เพิ่มการจำกัดการอัพโหลดรูปตามสถานะ
function checkStatusImageUpload(status) {
   const allowedStatuses = ['🟡 กำลังดำเนินการ', '🟢 จบงาน'];
   
   if (!allowedStatuses.includes(status)) {
       $('#editImageFile').prop('disabled', true);
       $('#editUploadArea').addClass('opacity-50 cursor-not-allowed');
       $('#editUploadArea').off('click');
       return false;
   } else {
       $('#editImageFile').prop('disabled', false);
       $('#editUploadArea').removeClass('opacity-50 cursor-not-allowed');
       $('#editUploadArea').on('click', function() {
           $('#editImageFile').click();
       });
       return true;
   }
}

// แยกฟังก์ชันส่งข้อมูลออกมาเพื่อใช้ซ้ำ
function submitFormData(formData) {
    // เพิ่มข้อมูลรูปภาพ
    formData.imagedata = currentImageData.data;
    formData.filename = currentImageData.filename;
    formData.filetype = currentImageData.filetype;
    
    // แสดง loading state
    showLoading();
    $('#submitBtn').prop('disabled', true).html('<i class="fas fa-spinner fa-spin mr-2"></i>กำลังส่ง...');
    
    // ส่งข้อมูลไปยัง Google Apps Script
    google.script.run
        .withSuccessHandler(handleSubmitSuccess)  // แก้ไขตรงนี้
        .withFailureHandler(handleSubmitError)    // แก้ไขตรงนี้
        .addRecord(formData);
}

function handleSubmitSuccess(result) {
    hideLoading();
    $('#submitBtn').prop('disabled', false).html('<i class="fas fa-paper-plane mr-2"></i>ส่งการแจ้งปัญหา');
    
    if (result.success) {
        // ดึงข้อมูลที่ส่งมาจาก server
        const recordData = result.data || {};
        const recordId = recordData.id || result.id || 'ไม่ระบุ';
        
        // สร้างข้อความสำหรับแสดงข้อมูลที่แจ้ง
        let detailsHtml = `
            <div class="text-left bg-gray-50 rounded-lg p-4 mb-4">
                <h4 class="font-semibold text-gray-800 mb-3 flex items-center">
                    <i class="fas fa-info-circle mr-2 text-blue-500"></i>
                    ข้อมูลการแจ้งปัญหา
                </h4>
                <div class="space-y-2 text-sm">
                    <div class="flex items-center justify-between border-b border-gray-200 pb-2">
                        <span class="font-medium text-gray-600">รหัสงาน:</span>
                        <span class="font-bold text-indigo-600">${recordId}</span>
                    </div>
                    
                    <div class="flex items-start justify-between border-b border-gray-200 pb-2">
                        <span class="font-medium text-gray-600">ประเภทปัญหา:</span>
                        <span class="text-gray-800 text-right">${$('#subject').val() || 'ไม่ระบุ'}</span>
                    </div>
                    
                    <div class="flex items-start justify-between border-b border-gray-200 pb-2">
                        <span class="font-medium text-gray-600">สถานที่:</span>
                        <span class="text-gray-800 text-right">${$('#building').val()} - ${$('#location').val()}</span>
                    </div>
                    
                    ${$('#details').val() ? `
                    <div class="flex items-start justify-between border-b border-gray-200 pb-2">
                        <span class="font-medium text-gray-600">รายละเอียด:</span>
                        <span class="text-gray-800 text-right max-w-xs">${$('#details').val().substring(0, 100)}${$('#details').val().length > 100 ? '...' : ''}</span>
                    </div>
                    ` : ''}
                    
                    ${$('#tel').val() ? `
                    <div class="flex items-center justify-between border-b border-gray-200 pb-2">
                        <span class="font-medium text-gray-600">เบอร์ติดต่อ:</span>
                        <span class="text-green-600 font-medium">
                            <i class="fas fa-phone mr-1"></i>${$('#tel').val()}
                        </span>
                    </div>
                    ` : `
                    <div class="flex items-center justify-between border-b border-gray-200 pb-2">
                        <span class="font-medium text-gray-600">เบอร์ติดต่อ:</span>
                        <span class="text-yellow-600 font-medium">
                            <i class="fas fa-exclamation-triangle mr-1"></i>ไม่ระบุ (ไม่สามารถติดตามได้)
                        </span>
                    </div>
                    `}
                    
                    <div class="flex items-center justify-between border-b border-gray-200 pb-2">
                        <span class="font-medium text-gray-600">สถานะ:</span>
                        <span class="text-orange-600 font-medium">
                            <i class="fas fa-clock mr-1"></i>🟠 รอดำเนินการ
                        </span>
                    </div>
                    
                    <div class="flex items-center justify-between">
                        <span class="font-medium text-gray-600">วันที่แจ้ง:</span>
                        <span class="text-gray-800">${new Date().toLocaleDateString('th-TH', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        })}</span>
                    </div>
                </div>
            </div>
            
            <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div class="flex items-start">
                    <i class="fas fa-lightbulb text-blue-500 text-lg mr-3 mt-1"></i>
                    <div class="text-sm text-blue-800">
                        <p class="font-semibold mb-2">ขั้นตอนต่อไป:</p>
                        <ul class="space-y-1 text-blue-700">
                            <li>• ระบบจะแจ้งเตือนทีมงานเพื่อดำเนินการ</li>
                            ${$('#tel').val() ? 
                                '<li>• คุณสามารถติดตามความคืบหน้าได้ด้วยเบอร์โทร <strong>' + $('#tel').val() + '</strong></li>' :
                                '<li>• เนื่องจากไม่มีเบอร์โทร จึงไม่สามารถติดตามงานได้</li>'
                            }
                            <li>• ทีมงานจะดำเนินการตามลำดับความสำคัญ</li>
                        </ul>
                    </div>
                </div>
            </div>
        `;
        
        // แสดง SweetAlert2 พร้อมข้อมูลละเอียด
        Swal.fire({
            icon: 'success',
            title: 'แจ้งปัญหาสำเร็จ!',
            html: detailsHtml,
            width: '600px',
            showConfirmButton: true,
            showCancelButton: $('#tel').val() ? true : false,
            confirmButtonText: '<i class="fas fa-home mr-2"></i>ตกลง',
            cancelButtonText: $('#tel').val() ? '<i class="fas fa-search mr-2"></i>ติดตามงาน' : '',
            confirmButtonColor: '#059669',
            cancelButtonColor: '#3B82F6',
            reverseButtons: true,
            allowOutsideClick: false,
            customClass: {
                popup: 'swal-wide',
                htmlContainer: 'text-left'
            }
        }).then((result) => {
            if (result.isDismissed && $('#tel').val()) {
                // ถ้ากดปุ่มติดตามงาน
                $('#trackingTel').val($('#tel').val());
                openTrackingModal();
                setTimeout(() => {
                    trackJob();
                }, 500);
            }
        });
        
        // รีเซ็ตฟอร์ม
        $('#reportForm')[0].reset();
        removeImage();
        
        // ล้างข้อมูลที่เก็บไว้
        localStorage.removeItem('reportFormData');
        
        // แจ้งเตือนผ่าน custom event
        dispatchCustomEvent('reportSubmitSuccess', {
            id: recordId,
            phone: $('#tel').val(),
            canTrack: !!$('#tel').val(),
            ...recordData
        });
        
        // เลื่อนหน้าขึ้นไปด้านบน
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
        
    } else {
        showAlert('error', 'เกิดข้อผิดพลาด', result.message || 'ไม่สามารถส่งการแจ้งปัญหาได้');
    }
}



function handleSubmitError(error) {
    hideLoading();
    $('#submitBtn').prop('disabled', false).html('<i class="fas fa-paper-plane mr-2"></i>ส่งการแจ้งปัญหา');
    
    console.error('Submit error:', error);
    
    let errorMessage = 'เกิดข้อผิดพลาดในการส่งข้อมูล';
    
    if (typeof error === 'string') {
        if (error.includes('timeout')) {
            errorMessage = 'การเชื่อมต่อหมดเวลา กรุณาลองใหม่อีกครั้ง';
        } else if (error.includes('permission')) {
            errorMessage = 'ไม่มีสิทธิ์เข้าถึงระบบ';
        } else if (error.includes('quota')) {
            errorMessage = 'ระบบใช้งานเกินขีดจำกัด กรุณาลองใหม่ในภายหลัง';
        }
    }
    
    showAlert('error', 'เกิดข้อผิดพลาด', errorMessage);
}

function handleReportSuccess(result) {
   hideLoading();
   
   if (result.success) {
       // แสดงข้อมูลสถิติใน console สำหรับ debug
       console.log('📊 Report Data:', result.data);
       
       displayReportResults(result.data, $('#reportType').val());
       
       // แสดงสถิติสั้นๆ
       const reportType = $('#reportType').val();
       const stats = getReportStats(result.data, reportType);
       
       showAlert('success', 'สร้างรายงานสำเร็จ', `พบข้อมูล ${stats.totalRecords} รายการ | ช่วงวันที่: ${stats.dateRange}`);
       
   } else {
       // Enhanced error messages
       let errorMessage = result.message;
       if (result.message === 'ไม่พบข้อมูลในช่วงวันที่ที่เลือก') {
           errorMessage = `
               <div class="text-left">
                   <p class="mb-2">${result.message}</p>
                   <div class="bg-yellow-50 p-3 rounded-lg">
                       <p class="text-sm text-yellow-800">💡 คำแนะนำ:</p>
                       <ul class="text-sm text-yellow-700 mt-1 space-y-1">
                           <li>• ลองเลือกช่วงวันที่ที่กว้างขึ้น</li>
                           <li>• ตรวจสอบว่ามีการแจ้งปัญหาในช่วงเวลาที่เลือก</li>
                       </ul>
                   </div>
               </div>
           `;
       }
       
       Swal.fire({
           title: 'ไม่พบข้อมูล',
           html: errorMessage,
           icon: 'warning',
           confirmButtonText: 'ตกลง'
       });
   }
}

// เพิ่ม CSS สำหรับ SweetAlert2 แบบกว้าง
$('<style>').prop('type', 'text/css').html(`
    .swal-wide {
        width: 90% !important;
        max-width: 500px !important;
    }
    
    .swal-wide .swal2-html-container {
        font-size: 14px !important;
        line-height: 1.6 !important;
    }
    
    @media (max-width: 768px) {
        .swal-wide {
            width: 95% !important;
            margin: 0 !important;
        }
    }
`).appendTo('head');

function handleReportError(error) {
   hideLoading();
   console.error('Report generation failed:', error);
   
   let errorMessage = 'เกิดข้อผิดพลาดในการสร้างรายงาน';
   let suggestions = '';
   
   if (typeof error === 'string') {
       if (error.includes('timeout')) {
           errorMessage = 'การเชื่อมต่อหมดเวลา';
           suggestions = `
               <div class="bg-blue-50 p-3 rounded-lg mt-3">
                   <p class="text-sm text-blue-800">💡 คำแนะนำ:</p>
                   <ul class="text-sm text-blue-700 mt-1 space-y-1">
                       <li>• ลองลดช่วงวันที่ที่เลือก</li>
                       <li>• ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต</li>
                       <li>• รอสักครู่แล้วลองใหม่</li>
                   </ul>
               </div>
           `;
       } else if (error.includes('permission')) {
           errorMessage = 'ไม่มีสิทธิ์เข้าถึงข้อมูลรายงาน';
           suggestions = `
               <div class="bg-red-50 p-3 rounded-lg mt-3">
                   <p class="text-sm text-red-800">กรุณาติดต่อผู้ดูแลระบบเพื่อขอสิทธิ์เข้าถึง</p>
               </div>
           `;
       }
   }

   Swal.fire({
       title: 'เกิดข้อผิดพลาด',
       html: `
           <div class="text-left">
               <p class="mb-2">${errorMessage}</p>
               ${suggestions}
           </div>
       `,
       icon: 'error',
       showCancelButton: true,
       confirmButtonText: '<i class="fas fa-retry mr-2"></i>ลองใหม่',
       cancelButtonText: 'ปิด',
       confirmButtonColor: '#3085d6'
   }).then((result) => {
       if (result.isConfirmed) {
           generateReport();
       }
   });
}

function getReportStats(data, reportType) {
   let totalRecords = 0;
   let dateRange = 'ไม่ระบุ';
   
   try {
       const dateFrom = $('#reportDateFrom').val();
       const dateTo = $('#reportDateTo').val();
       
       if (dateFrom && dateTo) {
           const fromDate = new Date(dateFrom).toLocaleDateString('th-TH');
           const toDate = new Date(dateTo).toLocaleDateString('th-TH');
           dateRange = `${fromDate} - ${toDate}`;
       }
       
       switch (reportType) {
           case 'summary':
               totalRecords = data.total || 0;
               break;
           case 'performance':
               totalRecords = data.records?.length || 0;
               break;
           case 'satisfaction':
               totalRecords = data.totalReviews || 0;
               break;
           case 'location':
               totalRecords = data.records?.length || 0;
               break;
       }
   } catch (error) {
       console.error('Error getting report stats:', error);
   }
   
   return { totalRecords, dateRange };
}


// Auto-set date range to last 30 days when reports tab is opened
function initializeReportDates() {
   const today = new Date();
   const thirtyDaysAgo = new Date();
   thirtyDaysAgo.setDate(today.getDate() - 30);
   
   const todayString = today.toISOString().split('T')[0];
   const thirtyDaysAgoString = thirtyDaysAgo.toISOString().split('T')[0];
   
   $('#reportDateFrom').val(thirtyDaysAgoString);
   $('#reportDateTo').val(todayString);
}


// ===========================================
// ADMIN FUNCTIONS
// ===========================================

function checkAdminSession() {
   const sessionData = localStorage.getItem('adminSession');
   if (sessionData) {
       try {
           const session = JSON.parse(sessionData);
           if (session.expiresAt > Date.now()) {
               currentSession = session;
               showAdminSection();
               return;
           }
       } catch (e) {
           console.error('Invalid session data:', e);
       }
   }
   localStorage.removeItem('adminSession');
   showPublicSection();
}

function openAdminLogin() {
   $('#adminLoginModal').removeClass('hidden').addClass('flex');
   $('#adminUsername').focus();
}

function closeAdminLogin() {
   $('#adminLoginModal').addClass('hidden').removeClass('flex');
   $('#adminLoginForm')[0].reset();
}

function handleAdminLogin(e) {
   e.preventDefault();
   
   const username = $('#adminUsername').val().trim();
   const password = $('#adminPassword').val().trim();
   
   if (!username || !password) {
       showAlert('warning', 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(handleLoginSuccess)
       .withFailureHandler(handleLoginError)
       .adminLogin(username, password);
}

function updateAllButtonStates() {
    if (currentSession) {
        // Desktop buttons
        $('#adminBtn').addClass('hidden');
        $('#logoutBtn').removeClass('hidden');
        
        // Mobile buttons
        $('#adminBtnMobile').addClass('hidden');
        $('#adminPanelBtnMobile').removeClass('hidden');
        $('#logoutBtnMobile').removeClass('hidden');
        
        // Update user info
        updateUserInfo(currentSession.username, currentSession.role);
        
        console.log('All buttons updated for logged in user:', currentSession.username);
    } else {
        // Desktop buttons
        $('#adminBtn').removeClass('hidden');
        $('#logoutBtn').addClass('hidden');
        
        // Mobile buttons
        $('#adminBtnMobile').removeClass('hidden');
        $('#adminPanelBtnMobile').addClass('hidden');
        $('#logoutBtnMobile').addClass('hidden');
        
        // Clear user info
        updateUserInfo(null, null);
        
        console.log('All buttons updated for logged out state');
    }
}



// แก้ไขฟังก์ชัน handleLoginSuccess
function handleLoginSuccess(result) {
    hideLoading();
    
    if (result.success) {
        currentSession = {
            sessionId: result.sessionId,
            username: result.username,
            role: result.role,
            permissions: result.permissions,
            expiresAt: result.expiresAt
        };
        
        localStorage.setItem('adminSession', JSON.stringify(currentSession));
        
        closeAdminLogin();
        showAdminSection();
        
        // อัพเดทสถานะปุ่มทั้งหมด
        updateAllButtonStates();
        
        showAlert('success', `เข้าสู่ระบบสำเร็จ ยินดีต้อนรับ ${result.username}`);
        
        dispatchCustomEvent('adminLoginSuccess', { username: result.username, role: result.role });
    } else {
        showAlert('error', 'เข้าสู่ระบบไม่สำเร็จ', result.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }
}

function handleLoginError(error) {
   hideLoading();
   console.error('Login error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ', 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้');
}

function adminLogout() {
    if (currentSession) {
        Swal.fire({
            title: 'ออกจากระบบ?',
            text: 'คุณแน่ใจหรือไม่ที่ต้องการออกจากระบบ Admin?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'ใช่, ออกจากระบบ',
            cancelButtonText: 'ยกเลิก'
        }).then((result) => {
            if (result.isConfirmed) {
                // ลบ session
                currentSession = null;
                localStorage.removeItem('adminSession');
                
                // อัพเดทสถานะปุ่มทั้งหมด
                updateAllButtonStates();
                
                showPublicSection();
                showAlert('success', 'ออกจากระบบเรียบร้อย');
                
                dispatchCustomEvent('adminLogout', {});
            }
        });
    }
}

function checkExistingSession() {
    const savedSession = localStorage.getItem('adminSession');
    if (savedSession) {
        try {
            const sessionData = JSON.parse(savedSession);
            if (sessionData.expiresAt > Date.now()) {
                currentSession = sessionData;
                
                // อัพเดทสถานะปุ่มทั้งหมด
                updateAllButtonStates();
                
                console.log('Session restored for:', currentSession.username);
                return true;
            } else {
                localStorage.removeItem('adminSession');
                console.log('Session expired, removed from storage');
            }
        } catch (error) {
            console.error('Error parsing saved session:', error);
            localStorage.removeItem('adminSession');
        }
    }
    
    // ถ้าไม่มี session ให้อัพเดทสถานะปุ่มเป็นแบบยังไม่ login
    updateAllButtonStates();
    return false;
}

function updateUserInfo(username, role) {
    if (username && role) {
        document.getElementById('currentUserName').textContent = username;
        document.getElementById('currentUserRole').textContent = role;
        document.getElementById('userInfo').classList.remove('hidden');
        
        // อัพเดทใน admin section ด้วย
        $('#currentUser').text(username);
        $('#currentRole').text(role);
        
    } else {
        document.getElementById('userInfo').classList.add('hidden');
        $('#currentUser').text('');
        $('#currentRole').text('');
    }
}

function performAdminLogout() {
    if (currentSession) {
        showLoading();
        google.script.run
            .withSuccessHandler(() => {
                hideLoading();
                
                // ล้างข้อมูล session
                currentSession = null;
                localStorage.removeItem('adminSession');
                
                // ลบปุ่มกลับ Admin
                $('#returnToAdminBtn').remove();
                
                // รีเซ็ต session storage
                sessionStorage.removeItem('adminReturnHintShown');
                sessionStorage.removeItem('adminWelcomeShown');
                sessionStorage.removeItem('welcomeShown');
                
                // แสดงหน้าหลัก
                showPublicSection();
                showAlert('success', 'ออกจากระบบสำเร็จ');
                
                // ล้าง charts
                Object.values(dashboardCharts).forEach(chart => {
                    if (chart) chart.destroy();
                });
                dashboardCharts = {};
            })
            .withFailureHandler(() => {
                hideLoading();
                
                // แม้ว่าจะ error ก็ logout ให้
                currentSession = null;
                localStorage.removeItem('adminSession');
                $('#returnToAdminBtn').remove();
                showPublicSection();
                showAlert('info', 'ออกจากระบบแล้ว');
            })
            .adminLogout(currentSession.sessionId);
    }
}

function showAdminSection() {
   $('#publicSection').addClass('hidden');
   $('#adminSection').removeClass('hidden');
   $('#adminBtn').addClass('hidden');
   $('#logoutBtn').removeClass('hidden');
   $('#currentUser').text(currentSession ? currentSession.username : '');
   $('#currentRole').text(currentSession ? currentSession.role : '');
   
   checkTabPermissions();
   switchTab('records');
}

// ปรับปรุงฟังก์ชัน showPublicSection
function showPublicSection() {
    $('#adminSection').addClass('hidden');
    $('#publicSection').removeClass('hidden');
    
    // ไม่ลบ session และไม่รีเซ็ต charts เมื่อเป็นการ switch แบบชั่วคราว
    if (!$('#returnToAdminBtn').length) {
        // ถ้าไม่มีปุ่มกลับ Admin แสดงว่าเป็นการ logout จริง
        $('#logoutBtn').addClass('hidden');
        $('#adminBtn').removeClass('hidden');
        
        // ลบ charts เฉพาะเมื่อ logout จริง
        Object.values(dashboardCharts).forEach(chart => {
            if (chart) chart.destroy();
        });
        dashboardCharts = {};
        
        // ลบ session data
        currentSession = null;
        localStorage.removeItem('adminSession');
    } else {
        // ถ้ามีปุ่มกลับ Admin แสดงว่าเป็นการ switch ชั่วคราว
        $('#logoutBtn').removeClass('hidden');
        $('#adminBtn').addClass('hidden');
    }
    
    // เพิ่มเอฟเฟกต์การเปลี่ยนหน้า
    $('#publicSection').hide().fadeIn(400);
}

// ===========================================
// TRACKING FUNCTIONS
// ===========================================

function openTrackingModal() {
    $('#trackingModal').removeClass('hidden').addClass('flex');
    $('#trackingTel').focus();
  
}

function closeTrackingModal() {
   $('#trackingModal').addClass('hidden').removeClass('flex');
   $('#trackingTel').val('');
   $('#trackingResults').addClass('hidden').html('');
}


</script>