<script>


function handleDeleteLocationSuccess(result) {
   if (result.success) {
       showSimpleSuccess(
           '🗑️ ลบสถานที่สำเร็จ!',
           'ลบสถานที่เรียบร้อยแล้ว',
           () => {
               loadLocationsData();
               
               // ปรับ pagination ถ้าจำเป็น
               const newTotal = filteredLocationsData.length - 1;
               const maxPage = Math.ceil(newTotal / locationsPerPage);
               if (currentLocationsPage > maxPage && maxPage > 0) {
                   currentLocationsPage = maxPage;
               }
           }
       );
   } else {
       showLocationError('ลบสถานที่ไม่สำเร็จ', result.message);
   }
}

function handleDeleteLocationError(error) {
   console.error('Delete location error:', error);
   
   if (error.message === 'Timeout') {
       showLocationError('หมดเวลาการเชื่อมต่อ', 'การลบสถานที่ใช้เวลานานเกินไป กรุณาลองใหม่อีกครั้ง');
   } else {
       showLocationError('เกิดข้อผิดพลาด', 'ไม่สามารถลบสถานที่ได้ กรุณาลองใหม่อีกครั้ง');
   }
}

// ===========================================
// ฟังก์ชันจัดการ Import/Export
// ===========================================

function showImportLocationModal() {
   Swal.fire({
       title: '📥 นำเข้าข้อมูลสถานที่',
       html: `
           <div class="text-left">
               <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                   <h4 class="text-blue-800 font-medium mb-2">
                       <i class="fas fa-info-circle mr-2"></i>
                       วิธีการนำเข้าข้อมูล
                   </h4>
                   <ol class="text-blue-700 text-sm space-y-1 list-decimal list-inside">
                       <li>ดาวน์โหลดไฟล์ตัวอย่าง CSV</li>
                       <li>เปิดไฟล์ด้วย Excel หรือ Google Sheets</li>
                       <li>กรอกข้อมูลตามรูปแบบที่กำหนด</li>
                       <li>บันทึกเป็นไฟล์ CSV (UTF-8)</li>
                       <li>อัพโหลดไฟล์ที่นี่</li>
                   </ol>
               </div>
               
               <div class="space-y-4">
                   <div>
                       <button onclick="downloadLocationTemplate()" 
                               class="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg transition-colors">
                           <i class="fas fa-download mr-2"></i>
                           ดาวน์โหลดไฟล์ตัวอย่าง CSV
                       </button>
                   </div>
                   
                   <div>
                       <label class="block text-sm font-medium text-gray-700 mb-2">
                           <i class="fas fa-upload mr-1"></i>
                           เลือกไฟล์ CSV
                       </label>
                       <input type="file" id="importLocationFile" accept=".csv"
                              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500">
                       <p class="text-xs text-gray-500 mt-1">รองรับไฟล์ .csv เท่านั้น (ขนาดไม่เกิน 1MB)</p>
                   </div>
                   
                   <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                       <h4 class="text-yellow-800 font-medium text-sm mb-1">
                           <i class="fas fa-exclamation-triangle mr-1"></i>
                           ข้อควรระวัง:
                       </h4>
                       <ul class="text-yellow-700 text-xs space-y-1">
                           <li>• ตรวจสอบข้อมูลให้ถูกต้องก่อนนำเข้า</li>
                           <li>• หากมีข้อมูลซ้ำกัน ระบบจะข้ามรายการนั้น</li>
                           <li>• การนำเข้าจะไม่แทนที่ข้อมูลเดิม</li>
                       </ul>
                   </div>
               </div>
           </div>
       `,
       showCancelButton: true,
       confirmButtonText: '<i class="fas fa-upload mr-2"></i>นำเข้าข้อมูล',
       cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
       confirmButtonColor: '#4f46e5',
       cancelButtonColor: '#6b7280',
       customClass: {
           popup: 'swal2-popup-large'
       },
       preConfirm: () => {
           const fileInput = document.getElementById('importLocationFile');
           const file = fileInput.files[0];
           
           if (!file) {
               Swal.showValidationMessage('กรุณาเลือกไฟล์ CSV');
               return false;
           }
           
           if (!file.name.toLowerCase().endsWith('.csv')) {
               Swal.showValidationMessage('กรุณาเลือกไฟล์ CSV เท่านั้น');
               return false;
           }
           
           if (file.size > 1024 * 1024) { // 1MB
               Swal.showValidationMessage('ไฟล์มีขนาดใหญ่เกินไป (สูงสุด 1MB)');
               return false;
           }
           
           return file;
       }
   }).then((result) => {
       if (result.isConfirmed) {
           processImportLocation(result.value);
       }
   });
}

function downloadLocationTemplate() {
   const csvTemplate = `building,location,description
"อาคาร A ชั้น 1","ห้องตัวอย่าง","คำอธิบายตัวอย่าง"
"อาคาร A ชั้น 2","ห้องประชุม","ห้องประชุมขนาดใหญ่"
"อาคาร B ชั้น 1","แผนกต้อนรับ","จุดต้อนรับผู้มาติดต่อ"
"อาคาร B ชั้น 2","ห้องสำนักงาน","พื้นที่ทำงานทั่วไป"`;
   
   const blob = new Blob([csvTemplate], { type: 'text/csv;charset=utf-8;' });
   const link = document.createElement('a');
   const url = URL.createObjectURL(blob);
   link.setAttribute('href', url);
   link.setAttribute('download', 'template_locations.csv');
   link.style.visibility = 'hidden';
   document.body.appendChild(link);
   link.click();
   document.body.removeChild(link);
   URL.revokeObjectURL(url);
   
   showAlert('success', 'ดาวน์โหลดสำเร็จ', 'ไฟล์ตัวอย่างได้ถูกดาวน์โหลดแล้ว');
}

function processImportLocation(file) {
   Swal.fire({
       title: 'กำลังนำเข้าข้อมูล...',
       html: `
           <div class="text-center py-4">
               <div class="custom-spinner h-12 w-12 mx-auto mb-4"></div>
               <p class="text-gray-600 mb-2">กำลังอ่านและตรวจสอบไฟล์</p>
               <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
                   <p class="text-blue-700 text-sm">กรุณารอสักครู่...</p>
               </div>
           </div>
       `,
       allowOutsideClick: false,
       allowEscapeKey: false,
       showConfirmButton: false
   });
   
   const reader = new FileReader();
   reader.onload = function(e) {
       const csvData = e.target.result;
       
       withTimeout(
           new Promise((resolve, reject) => {
               google.script.run
                   .withSuccessHandler(resolve)
                   .withFailureHandler(reject)
                   .importLocationsFromCSV(csvData, currentSession.sessionId);
           }),
           30000
       )
       .then(handleImportSuccess)
       .catch(handleImportError);
   };
   
   reader.onerror = function() {
       showLocationError('เกิดข้อผิดพลาด', 'ไม่สามารถอ่านไฟล์ได้ กรุณาลองใหม่อีกครั้ง');
   };
   
   reader.readAsText(file);
}

function handleImportSuccess(result) {
   if (result.success) {
       const importedCount = result.imported || 0;
       const skippedCount = result.skipped || 0;
       const errorCount = result.errors || 0;
       
       Swal.fire({
           icon: 'success',
           title: '📥 นำเข้าข้อมูลเสร็จสิ้น!',
           html: `
               <div class="text-center">
                   <div class="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                       <p class="text-green-700 font-medium mb-2">ผลการนำเข้าข้อมูล</p>
                       <div class="grid grid-cols-3 gap-4 text-sm">
                           <div class="text-center">
                               <div class="text-2xl font-bold text-green-600">${importedCount}</div>
                               <div class="text-green-600">เพิ่มสำเร็จ</div>
                           </div>
                           <div class="text-center">
                               <div class="text-2xl font-bold text-yellow-600">${skippedCount}</div>
                               <div class="text-yellow-600">ข้ามแล้ว</div>
                           </div>
                           <div class="text-center">
                               <div class="text-center">
                               <div class="text-2xl font-bold text-red-600">${errorCount}</div>
                               <div class="text-red-600">ผิดพลาด</div>
                           </div>
                       </div>
                   </div>
                   
                   ${skippedCount > 0 ? `
                       <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
                           <p class="text-yellow-700 text-sm">
                               <i class="fas fa-info-circle mr-1"></i>
                               ข้อมูลที่ข้ามเป็นรายการที่มีอยู่แล้วในระบบ
                           </p>
                       </div>
                   ` : ''}
                   
                   ${errorCount > 0 ? `
                       <div class="bg-red-50 border border-red-200 rounded-lg p-3">
                           <p class="text-red-700 text-sm">
                               <i class="fas fa-exclamation-triangle mr-1"></i>
                               มีข้อมูลบางส่วนที่ไม่สามารถนำเข้าได้เนื่องจากรูปแบบไม่ถูกต้อง
                           </p>
                       </div>
                   ` : ''}
               </div>
           `,
           confirmButtonColor: '#10b981',
           confirmButtonText: '<i class="fas fa-check mr-2"></i>ตกลง',
           timer: importedCount > 0 ? 3000 : 0,
           timerProgressBar: importedCount > 0
       }).then(() => {
           if (importedCount > 0) {
               loadLocationsData();
           }
       });
   } else {
       showLocationError('นำเข้าข้อมูลไม่สำเร็จ', result.message || 'เกิดข้อผิดพลาดในการนำเข้าข้อมูล');
   }
}

function handleImportError(error) {
   console.error('Import error:', error);
   
   if (error.message === 'Timeout') {
       showLocationError('หมดเวลาการเชื่อมต่อ', 'การนำเข้าข้อมูลใช้เวลานานเกินไป กรุณาลองใหม่อีกครั้ง');
   } else {
       showLocationError('เกิดข้อผิดพลาด', 'ไม่สามารถนำเข้าข้อมูลได้ กรุณาตรวจสอบรูปแบบไฟล์และลองใหม่อีกครั้ง');
   }
}

function exportLocations() {
   if (filteredLocationsData.length === 0) {
       showAlert('warning', 'ไม่มีข้อมูลสำหรับส่งออก', 'กรุณาเพิ่มข้อมูลสถานที่ก่อนทำการส่งออก');
       return;
   }
   
   Swal.fire({
       title: '📤 ส่งออกข้อมูลสถานที่',
       html: `
           <div class="text-left">
               <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                   <h4 class="text-blue-800 font-medium mb-2">
                       <i class="fas fa-info-circle mr-2"></i>
                       ข้อมูลที่จะส่งออก
                   </h4>
                   <div class="text-blue-700 text-sm space-y-1">
                       <p>• จำนวนสถานที่: <strong>${filteredLocationsData.length}</strong> รายการ</p>
                       <p>• รูปแบบไฟล์: CSV (UTF-8)</p>
                       <p>• เข้ากันได้กับ: Excel, Google Sheets</p>
                       ${currentLocationSearch || currentBuildingFilter ? `
                           <p class="text-yellow-700 bg-yellow-100 p-2 rounded mt-2">
                               <i class="fas fa-filter mr-1"></i>
                               กำลังส่งออกข้อมูลที่กรองแล้ว
                           </p>
                       ` : ''}
                   </div>
               </div>
               
               <div class="space-y-3">
                   <label class="flex items-center">
                       <input type="radio" name="exportType" value="current" checked
                              class="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500">
                       <span class="ml-3 text-sm text-gray-700">
                           ส่งออกข้อมูลปัจจุบัน (${filteredLocationsData.length} รายการ)
                       </span>
                   </label>
                   
                   <label class="flex items-center">
                       <input type="radio" name="exportType" value="all"
                              class="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500">
                       <span class="ml-3 text-sm text-gray-700">
                           ส่งออกข้อมูลทั้งหมด (${currentLocationsData.length} รายการ)
                       </span>
                   </label>
               </div>
           </div>
       `,
       showCancelButton: true,
       confirmButtonText: '<i class="fas fa-download mr-2"></i>ส่งออกข้อมูล',
       cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
       confirmButtonColor: '#3b82f6',
       cancelButtonColor: '#6b7280',
       customClass: {
           popup: 'swal2-popup-large'
       },
       preConfirm: () => {
           const exportType = document.querySelector('input[name="exportType"]:checked').value;
           return exportType;
       }
   }).then((result) => {
       if (result.isConfirmed) {
           processExportLocations(result.value);
       }
   });
}

function processExportLocations(exportType) {
   Swal.fire({
       title: 'กำลังส่งออกข้อมูล...',
       html: `
           <div class="text-center py-4">
               <div class="custom-spinner h-12 w-12 mx-auto mb-4"></div>
               <p class="text-gray-600 mb-2">กำลังเตรียมไฟล์ CSV</p>
               <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
                   <p class="text-blue-700 text-sm">กรุณารอสักครู่...</p>
               </div>
           </div>
       `,
       allowOutsideClick: false,
       allowEscapeKey: false,
       showConfirmButton: false
   });
   
   const dataToExport = exportType === 'all' ? currentLocationsData : filteredLocationsData;
   
   withTimeout(
       new Promise((resolve, reject) => {
           google.script.run
               .withSuccessHandler(resolve)
               .withFailureHandler(reject)
               .exportLocationsToCSV(dataToExport, currentSession.sessionId);
       }),
       20000
   )
   .then(handleExportSuccess)
   .catch(handleExportError);
}

function handleExportSuccess(result) {
   if (result.success) {
       const blob = new Blob([result.data], { type: 'text/csv;charset=utf-8;' });
       const link = document.createElement('a');
       const url = URL.createObjectURL(blob);
       const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
       link.setAttribute('href', url);
       link.setAttribute('download', `locations_${timestamp}.csv`);
       link.style.visibility = 'hidden';
       document.body.appendChild(link);
       link.click();
       document.body.removeChild(link);
       URL.revokeObjectURL(url);
       
       Swal.fire({
           icon: 'success',
           title: '📤 ส่งออกข้อมูลสำเร็จ!',
           html: `
               <div class="text-center">
                   <div class="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                       <p class="text-green-700 font-medium">ดาวน์โหลดไฟล์ CSV เรียบร้อยแล้ว</p>
                   </div>
                   <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
                       <p class="text-blue-700 text-sm">
                           <i class="fas fa-info-circle mr-1"></i>
                           ไฟล์จะถูกบันทึกในโฟลเดอร์ Downloads ของคุณ
                       </p>
                   </div>
               </div>
           `,
           confirmButtonColor: '#10b981',
           confirmButtonText: '<i class="fas fa-check mr-2"></i>ตกลง',
           timer: 2500,
           timerProgressBar: true
       });
   } else {
       showLocationError('ส่งออกข้อมูลไม่สำเร็จ', result.message || 'เกิดข้อผิดพลาดในการส่งออกข้อมูล');
   }
}

function handleExportError(error) {
   console.error('Export error:', error);
   
   if (error.message === 'Timeout') {
       showLocationError('หมดเวลาการเชื่อมต่อ', 'การส่งออกข้อมูลใช้เวลานานเกินไป กรุณาลองใหม่อีกครั้ง');
   } else {
       showLocationError('เกิดข้อผิดพลาด', 'ไม่สามารถส่งออกข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
   }
}

// ===========================================
// ฟังก์ชันจัดการโลโก้
// ===========================================

function handleLogoUpload(event) {
   const file = event.target.files[0];
   
   if (!file) return;
   
   // ตรวจสอบประเภทไฟล์
   const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
   if (!validTypes.includes(file.type)) {
       showAlert('warning', 'ประเภทไฟล์ไม่ถูกต้อง', 'กรุณาเลือกไฟล์ JPG, PNG หรือ GIF เท่านั้น');
       event.target.value = '';
       return;
   }
   
   // ตรวจสอบขนาดไฟล์ (2MB = 2097152 bytes)
   if (file.size > 2097152) {
       showAlert('warning', 'ไฟล์ใหญ่เกินไป', 'กรุณาเลือกไฟล์ที่มีขนาดไม่เกิน 2MB');
       event.target.value = '';
       return;
   }
   
   // แสดง progress bar
   showLogoUploadProgress();
   
   // อ่านไฟล์และแสดงตัวอย่าง
   const reader = new FileReader();
   reader.onload = function(e) {
       const imageData = e.target.result;
       
       // ตรวจสอบขนาดภาพ และปรับขนาดถ้าจำเป็น
       resizeAndDisplayLogo(imageData, file.name, (resizedData) => {
           currentLogoData = {
               data: resizedData,
               filename: file.name,
               type: file.type
           };
           
           displayCurrentLogo(resizedData);
           hideLogoUploadProgress();
           
           // แสดงปุ่มลบ
           $('#removeLogoBtn').show();
           
           showAlert('success', 'อัพโหลดโลโก้สำเร็จ', 'กรุณากดบันทึกการตั้งค่าเพื่อเซฟโลโก้');
       });
   };
   
   reader.onerror = function() {
       hideLogoUploadProgress();
       showAlert('error', 'เกิดข้อผิดพลาด', 'ไม่สามารถอ่านไฟล์ได้');
       event.target.value = '';
   };
   
   reader.readAsDataURL(file);
}

function resizeAndDisplayLogo(imageData, filename, callback) {
   const canvas = document.createElement('canvas');
   const ctx = canvas.getContext('2d');
   const img = new Image();
   
   img.onload = function() {
       // กำหนดขนาดสูงสุด
       const maxWidth = 200;
       const maxHeight = 200;
       
       let { width, height } = img;
       
       // คำนวณขนาดใหม่
       if (width > height) {
           if (width > maxWidth) {
               height = height * (maxWidth / width);
               width = maxWidth;
           }
       } else {
           if (height > maxHeight) {
               width = width * (maxHeight / height);
               height = maxHeight;
           }
       }
       
       // ตั้งค่า canvas
       canvas.width = width;
       canvas.height = height;
       
       // วาดภาพลงใน canvas
       ctx.drawImage(img, 0, 0, width, height);
       
       // แปลงเป็น base64
       const resizedData = canvas.toDataURL('image/jpeg', 0.8);
       callback(resizedData);
   };
   
   img.onerror = function() {
       hideLogoUploadProgress();
       showAlert('error', 'เกิดข้อผิดพลาด', 'ไม่สามารถประมวลผลภาพได้');
   };
   
   img.src = imageData;
}

function displayCurrentLogo(logoData) {
   const container = $('#currentLogo');
   
   if (logoData) {
       container.html(`
           <img src="${logoData}" alt="โลโก้ระบบ" 
                class="w-full h-full object-contain rounded-lg logo-preview">
       `);
       $('#currentLogoContainer').removeClass('border-dashed bg-gray-50')
                                 .addClass('border-solid bg-white');
   } else {
       container.html(`
           <i class="fas fa-image text-gray-400 text-3xl mb-2"></i>
           <p class="text-xs text-gray-500">ไม่มีโลโก้</p>
       `);
       $('#currentLogoContainer').removeClass('border-solid bg-white')
                                 .addClass('border-dashed bg-gray-50');
   }
}

function removeLogo() {
   Swal.fire({
       title: '⚠️ ยืนยันการลบโลโก้',
       text: 'คุณต้องการลบโลโก้ปัจจุบันหรือไม่?',
       icon: 'warning',
       showCancelButton: true,
       confirmButtonColor: '#dc2626',
       cancelButtonColor: '#6b7280',
       confirmButtonText: '<i class="fas fa-trash mr-2"></i>ลบโลโก้',
       cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก'
   }).then((result) => {
       if (result.isConfirmed) {
           currentLogoData = null;
           displayCurrentLogo(null);
           $('#removeLogoBtn').hide();
           $('#logoUpload').val('');
           
           showAlert('success', 'ลบโลโก้สำเร็จ', 'กรุณากดบันทึกการตั้งค่าเพื่อยืนยันการลบ');
       }
   });
}

function showLogoUploadProgress() {
   $('#logoUploadProgress').removeClass('hidden');
   animateProgressBar();
}

function hideLogoUploadProgress() {
   $('#logoUploadProgress').addClass('hidden');
   $('#logoProgressBar').css('width', '0%');
}

function animateProgressBar() {
   let progress = 0;
   const interval = setInterval(() => {
       progress += Math.random() * 15;
       if (progress >= 100) {
           progress = 100;
           clearInterval(interval);
       }
       $('#logoProgressBar').css('width', progress + '%');
   }, 200);
}

// ===========================================
// ฟังก์ชันการตั้งค่าระบบ
// ===========================================

function loadSystemConfig() {
   if (!currentSession) {
       showAlert('warning', 'กรุณาเข้าสู่ระบบก่อน');
       return;
   }
   
   showLoading();
   
   google.script.run
       .withSuccessHandler(function(result) {
           handleConfigDataSuccess(result);
           // โหลดโลโก้
           if (result.success && result.data.logo_data) {
               currentLogoData = {
                   data: result.data.logo_data,
                   filename: result.data.logo_filename || 'logo.jpg',
                   type: result.data.logo_type || 'image/jpeg'
               };
               displayCurrentLogo(result.data.logo_data);
               $('#removeLogoBtn').show();
           } else {
               displayCurrentLogo(null);
               $('#removeLogoBtn').hide();
           }
           
           // อัพเดทชื่อเว็บ
           if (result.success && result.data.app_name) {
               updateAppTitle(result.data.app_name);
           }
           
           // อัพเดทโลโก้ในหน้าหลัก
           if (result.success && result.data.logo_data) {
               updateMainLogo(result.data.logo_data);
           }
       })
       .withFailureHandler(handleConfigDataError)
       .getSystemConfig(currentSession.sessionId);
}

function handleConfigDataSuccess(result) {
   hideLoading();
   
   if (result.success) {
       const config = result.data;
       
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
       
       // จัดการ notification settings
       toggleNotificationSettings();
       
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
       maintenance_mode: $('#configMaintenanceMode').is(':checked')
   };
   
   // เพิ่มข้อมูลโลโก้
   if (currentLogoData) {
       configData.logo_data = currentLogoData.data;
       configData.logo_filename = currentLogoData.filename;
       configData.logo_type = currentLogoData.type;
   } else {
       configData.logo_data = null;
       configData.logo_filename = null;
       configData.logo_type = null;
   }
   
   if (!configData.app_name) {
       showAlert('warning', 'กรุณากรอกชื่อแอปพลิเคชัน');
       $('#configAppName').focus();
       return;
   }
   
   if (configData.notification_enabled && (!configData.telegram_bot_token || !configData.telegram_chat_id)) {
       showAlert('warning', 'กรุณากรอกข้อมูล Telegram Bot Token และ Chat ID');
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
       showSimpleSuccess(
           '✅ บันทึกการตั้งค่าสำเร็จ!',
           'ระบบได้อัพเดทการตั้งค่าแล้ว',
           () => {
               // อัพเดทชื่อเว็บทันที
               const appName = $('#configAppName').val().trim();
               if (appName) {
                   updateAppTitle(appName);
               }
               
               // อัพเดทโลโก้ในหน้าหลัก
               if (currentLogoData) {
                   updateMainLogo(currentLogoData.data);
               }
               
               // โหลดการตั้งค่าใหม่
               loadSystemConfig();
           }
       );
   } else {
       showAlert('error', 'เกิดข้อผิดพลาด', result.message);
   }
}

function handleConfigUpdateError(error) {
   hideLoading();
   console.error('Config update error:', error);
   showAlert('error', 'เกิดข้อผิดพลาดในการบันทึกการตั้งค่า');
}

function resetConfigForm() {
   Swal.fire({
       title: '⚠️ ยืนยันการรีเซ็ต',
       text: 'คุณต้องการรีเซ็ตการตั้งค่าทั้งหมดหรือไม่?',
       icon: 'warning',
       showCancelButton: true,
       confirmButtonColor: '#dc2626',
       cancelButtonColor: '#6b7280',
       confirmButtonText: '<i class="fas fa-undo mr-2"></i>รีเซ็ต',
       cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก'
   }).then((result) => {
       if (result.isConfirmed) {
           $('#configForm')[0].reset();
           currentLogoData = null;
           displayCurrentLogo(null);
           $('#removeLogoBtn').hide();
           showAlert('info', 'รีเซ็ตการตั้งค่าแล้ว', 'กรุณากรอกข้อมูลใหม่');
       }
   });
}

function toggleNotificationSettings() {
   const isEnabled = $('#configNotificationEnabled').is(':checked');
   const isEmailEnabled = $('#configEmailNotifications').is(':checked');
   
   if (isEnabled) {
       $('#telegramSettings').removeClass('opacity-50').find('input').prop('disabled', false);
   } else {
       $('#telegramSettings').addClass('opacity-50').find('input').prop('disabled', true);
   }
   
   if (isEmailEnabled) {
       $('#configEmailList').prop('disabled', false).removeClass('opacity-50');
   } else {
       $('#configEmailList').prop('disabled', true).addClass('opacity-50');
   }
}

// ===========================================
// ฟังก์ชันอัพเดทโลโก้ในหน้าหลัก
// ===========================================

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

function updateMainLogo(logoData) {
   if (logoData && logoData.trim() !== '') {
       // อัพเดทโลโก้ในส่วน header
       const headerLogo = $('#mainLogo');
       if (headerLogo.length) {
           headerLogo.attr('src', logoData).show();
       } else {
           // สร้าง element โลโก้ใหม่ถ้ายังไม่มี
           $('#mainTitle').prepend(`
               <img id="mainLogo" src="${logoData}" alt="โลโก้" 
                    class="h-8 w-8 mr-3 object-contain inline-block">
           `);
       }
       
       // อัพเดทโลโก้ในส่วน admin
       const adminLogo = $('#adminLogo');
       if (adminLogo.length) {
           adminLogo.attr('src', logoData).show();
       } else {
           $('#adminAppName').prepend(`
               <img id="adminLogo" src="${logoData}" alt="โลโก้" 
                    class="h-6 w-6 mr-2 object-contain inline-block">
           `);
       }
       
       // อัพเดท favicon
       updateFavicon(logoData);
       
   } else {
       // ลบโลโก้ถ้าไม่มี
       $('#mainLogo').remove();
       $('#adminLogo').remove();
   }
}

function updateFavicon(logoData) {
   try {
       // ลบ favicon เดิม
       $('link[rel="icon"], link[rel="shortcut icon"]').remove();
       
       // เพิ่ม favicon ใหม่
       $('head').append(`<link rel="icon" type="image/x-icon" href="${logoData}">`);
   } catch (error) {
       console.warn('Cannot update favicon:', error);
   }
}

function loadInitialConfig() {
   google.script.run
       .withSuccessHandler(function(result) {
           if (result.success) {
               if (result.data.app_name) {
                   updateAppTitle(result.data.app_name);
               }
               if (result.data.logo_data) {
                   updateMainLogo(result.data.logo_data);
               }
           }
       })
       .withFailureHandler(function(error) {
           console.log('Cannot load initial config:', error);
       })
       .getSystemConfigPublic();
}

// ===========================================
// ฟังก์ชันช่วยเหลือ
// ===========================================

function showLocationError(title, message) {
   clearModal(); // เคลียร์ modal เดิมก่อน
   
   safeModal({
       icon: 'error',
       title: title,
       html: `
           <div class="text-center">
               <p class="text-gray-600 mb-4">${message}</p>
               <div class="bg-gray-50 border border-gray-200 rounded-lg p-3">
                   <p class="text-gray-600 text-sm">
                       <i class="fas fa-lightbulb mr-1"></i>
                       หากปัญหายังคงอยู่ กรุณาติดต่อผู้ดูแลระบบ
                   </p>
               </div>
           </div>
       `,
       confirmButtonColor: '#dc2626',
       confirmButtonText: '<i class="fas fa-times mr-2"></i>ปิด',
       allowOutsideClick: true,
       allowEscapeKey: true,
       customClass: {
           popup: 'error-shake'
       }
   }).then(() => {
       clearModal();
   });
}

function formatThaiDate(dateString) {
   if (!dateString) return '-';
   
   try {
       const date = new Date(dateString);
       const thaiMonths = [
           'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
           'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
       ];
       
       const day = date.getDate();
       const month = thaiMonths[date.getMonth()];
       const year = date.getFullYear() + 543;
       
       return `${day} ${month} ${year}`;
   } catch (error) {
       console.error('Date formatting error:', error);
       return '-';
   }
}

function formatThaiDateShort(dateString) {
   if (!dateString) return '-';
   
   try {
       const date = new Date(dateString);
       const day = String(date.getDate()).padStart(2, '0');
       const month = String(date.getMonth() + 1).padStart(2, '0');
       const year = String(date.getFullYear() + 543).slice(-2);
       
       return `${day}/${month}/${year}`;
   } catch (error) {
       console.error('Date formatting error:', error);
       return '-';
   }
}

function escapeHtml(text) {
   if (!text) return '';
   
   const map = {
       '&': '&amp;',
       '<': '&lt;',
       '>': '&gt;',
       '"': '&quot;',
       "'": '&#039;'
   };
   
   return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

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

// ===========================================
// PWA Support
// ===========================================

function initializePWA() {
   // สร้าง manifest.json สำหรับ PWA
   const pwaManifest = {
       "name": "ระบบจัดการสถานที่",
       "short_name": "LocationManager",
       "description": "ระบบจัดการสถานที่สำหรับการแจ้งซ่อม",
       "start_url": "/",
       "display": "standalone",
       "background_color": "#ffffff",
       "theme_color": "#4f46e5",
       "icons": [
           {
               "src": "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>📍</text></svg>",
               "sizes": "192x192",
               "type": "image/svg+xml"
           }
       ]
   };
   
   // สร้าง manifest.json
   const manifestBlob = new Blob([JSON.stringify(pwaManifest)], {type: 'application/json'});
   const manifestURL = URL.createObjectURL(manifestBlob);
   
   // เพิ่ม manifest link ถ้ายังไม่มี
   if (!$('link[rel="manifest"]').length) {
       $('head').append(`<link rel="manifest" href="${manifestURL}">`);
   }
   
   // เพิ่ม theme-color meta tag
   if (!$('meta[name="theme-color"]').length) {
       $('head').append('<meta name="theme-color" content="#4f46e5">');
   }
}

// ===========================================
// Event Listeners และ Initialization
// ===========================================

$(document).ready(function() {
   // เริ่มต้นฟังก์ชันเมื่อโหลดหน้าเสร็จ
   console.log('Location UI loaded successfully');
   
   // เริ่มต้น PWA
   initializePWA();
   
   // ตั้งค่า global event listeners
   setupGlobalEventListeners();
   
   // ตั้งค่า keyboard shortcuts
   setupKeyboardShortcuts();
   
   // ตั้งค่า performance optimization
   setupPerformanceOptimization();
   
   // ตั้งค่า notification settings
   $('#configNotificationEnabled').change(toggleNotificationSettings);
   $('#configEmailNotifications').change(toggleNotificationSettings);
});

function setupGlobalEventListeners() {
   // ESC key - บังคับปิด modal
   $(document).on('keydown', function(e) {
       if (e.keyCode === 27) { // ESC key
           forceCloseSwal();
       }
   });
   
   // คลิกนอก modal - บังคับปิด
   $(document).on('click', '.swal2-container', function(e) {
       if (e.target === this) {
           forceCloseSwal();
       }
   });
   
   // ป้องกัน multiple modal
   $(document).on('beforeunload', function() {
       forceCloseSwal();
   });
   
   // จัดการ Page Visibility API
   document.addEventListener('visibilitychange', function() {
       if (document.hidden && isModalProcessing) {
           forceCloseSwal();
       }
   });
   
   // Auto-save draft (สำหรับอนาคต)
   let autosaveTimer;
   $(document).on('input', 'input, textarea', function() {
       clearTimeout(autosaveTimer);
       autosaveTimer = setTimeout(() => {
           // Implement auto-save functionality here
           console.log('Auto-save triggered');
       }, 2000);
   });
}

function setupKeyboardShortcuts() {
   $(document).on('keydown', function(e) {
       // Enter ในช่องค้นหา
       if (e.keyCode === 13 && $(e.target).is('#locationSearch')) {
           e.preventDefault();
           filterLocations();
           return;
       }
       
       // Ctrl + A - เลือกทั้งหมดในหน้าปัจจุบัน
       if (e.ctrlKey && e.keyCode === 65 && $('#locationsContainer table').is(':visible')) {
           e.preventDefault();
           $('#selectAll').prop('checked', true).trigger('change');
           return;
       }
       
       // Delete - ลบรายการที่เลือก
       if (e.keyCode === 46 && selectedLocations.length > 0) {
           e.preventDefault();
           deleteSelectedLocations();
           return;
       }
       
       // F5 - รีเฟรชข้อมูล (ด้วย confirmation)
       if (e.keyCode === 116) {
           e.preventDefault();
           Swal.fire({
               title: 'รีเฟรชข้อมูลสถานที่?',
               text: 'การเลือกรายการจะถูกเคลียร์',
               icon: 'question',
               showCancelButton: true,
               confirmButtonText: 'รีเฟรช',
               cancelButtonText: 'ยกเลิก'
           }).then((result) => {
               if (result.isConfirmed) {
                   loadLocationsData();
               }
           });
           return;
       }
       
       // Shortcut keys สำหรับ actions ต่างๆ
       if (e.ctrlKey && e.shiftKey) {
           switch(e.keyCode) {
               case 65: // Ctrl+Shift+A - เพิ่มสถานที่
                   e.preventDefault();
                   showAddLocationModal();
                   break;
               case 73: // Ctrl+Shift+I - นำเข้าข้อมูล
                   e.preventDefault();
                   showImportLocationModal();
                   break;
               case 69: // Ctrl+Shift+E - ส่งออกข้อมูล
                   e.preventDefault();
                   exportLocations();
                   break;
           }
       }
   });
}

function setupPerformanceOptimization() {
   // Lazy loading สำหรับรูปภาพ (ถ้ามี)
   if ('IntersectionObserver' in window) {
       const imageObserver = new IntersectionObserver((entries, observer) => {
           entries.forEach(entry => {
               if (entry.isIntersecting) {
                   const img = entry.target;
                   img.src = img.dataset.src;
                   img.classList.remove('lazy');
                   observer.unobserve(img);
               }
           });
       });
       
       document.querySelectorAll('img[data-src]').forEach(img => {
           imageObserver.observe(img);
       });
   }
   
   // Prefetch สำหรับการโหลดหน้าถัดไป
   if ('requestIdleCallback' in window) {
       requestIdleCallback(() => {
           // Preload next page data if needed
           console.log('Performing background optimizations...');
       });
   }
}

// ===========================================
// CSS Styles และ Animations
// ===========================================

const locationUIStyles = `
<style>
/* ===== LOCATION UI STYLES ===== */

/* Custom Spinner */
.custom-spinner {
   border: 3px solid #f3f3f3;
   border-top: 3px solid #4f46e5;
   border-radius: 50%;
   animation: spin 1s linear infinite;
}

@keyframes spin {
   0% { transform: rotate(0deg); }
   100% { transform: rotate(360deg); }
}

/* Button Styles */
.btn-primary {
   @apply bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2;
}

.btn-secondary {
   @apply bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2;
}

.btn-success {
   @apply bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2;
}

.btn-danger {
   @apply bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2;
}

.btn-warning {
   @apply bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2;
}

.btn-info {
   @apply bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2;
}

/* Page Button Styles */
.page-btn {
   @apply px-3 py-2 text-sm border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-all duration-200;
   min-width: 40px;
}

.page-btn.active {
   @apply bg-indigo-600 text-white border-indigo-600 transform scale-105;
}

.page-btn:hover:not(.active):not(:disabled) {
   @apply transform scale-105 shadow-md;
}

.page-btn:disabled {
   @apply opacity-50 cursor-not-allowed;
}

/* Logo Upload Styles */
.logo-upload-area {
   transition: all 0.3s ease;
   cursor: pointer;
}

.logo-upload-area:hover {
   border-color: #8b5cf6;
   background-color: #faf5ff;
   transform: scale(1.02);
}

.logo-preview {
   max-width: 100%;
   max-height: 100%;
   object-fit: contain;
   border-radius: 8px;
   transition: all 0.3s ease;
}

.logo-preview:hover {
   transform: scale(1.1);
   box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

#logoUploadProgress .bg-gradient-to-r {
   background: linear-gradient(90deg, #8b5cf6, #a855f7);
   background-size: 200% 200%;
   animation: progressFlow 2s ease-in-out infinite;
}

@keyframes progressFlow {
   0% { background-position: 0% 50%; }
   50% { background-position: 100% 50%; }
   100% { background-position: 0% 50%; }
}

/* Logo ในหน้าหลัก */
#mainLogo, #adminLogo {
   transition: all 0.3s ease;
   border-radius: 4px;
}

#mainLogo:hover, #adminLogo:hover {
   transform: scale(1.05);
}

/* SweetAlert2 Custom Classes */
.swal2-confirm-success {
   @apply bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200;
}

.swal2-confirm-primary {
   @apply bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200;
}

.swal2-confirm-delete {
   @apply bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200;
}

.swal2-cancel-default {
   @apply bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-medium transition-all duration-200;
}

.swal2-popup-large {
   width: 600px !important;
   max-width: 90vw !important;
}

/* Animations */
@keyframes slideInUp {
   from {
       opacity: 0;
       transform: translateY(20px);
   }
   to {
       opacity: 1;
       transform: translateY(0);
   }
}

.location-row {
   animation: slideInUp 0.3s ease-out;
}

@keyframes success-scale {
   0% { transform: scale(1); }
   50% { transform: scale(1.05); }
   100% { transform: scale(1); }
}

.success-animation {
   animation: success-scale 0.3s ease-in-out;
}

@keyframes error-shake {
   0%, 100% { transform: translateX(0); }
   25% { transform: translateX(-5px); }
   75% { transform: translateX(5px); }
}

.error-shake {
   animation: error-shake 0.5s ease-in-out;
}

/* Table Styles */
.location-table-container {
   max-height: 70vh;
   overflow-y: auto;
}

.location-table-container::-webkit-scrollbar {
   height: 8px;
   width: 8px;
}

.location-table-container::-webkit-scrollbar-track {
   background: #f1f5f9;
   border-radius: 4px;
}

.location-table-container::-webkit-scrollbar-thumb {
   background: #cbd5e1;
   border-radius: 4px;
}

.location-table-container::-webkit-scrollbar-thumb:hover {
   background: #94a3b8;
}

.sticky-header {
   position: sticky;
   top: 0;
   background: white;
   z-index: 10;
   box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* Focus Styles */
input:focus, textarea:focus, select:focus {
   outline: none;
   box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
   border-color: #4f46e5;
}

/* Loading States */
.loading-pulse {
   animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes pulse {
   0%, 100% { opacity: 1; }
   50% { opacity: 0.5; }
}

/* Mobile Responsive */
@media (max-width: 768px) {
   .swal2-popup-large {
       width: 95vw !important;
       margin: 0 !important;
   }
   
   .page-btn {
       min-width: 35px;
       padding: 0.5rem 0.75rem;
       font-size: 0.75rem;
   }
   
   .location-table-container {
       overflow-x: auto;
       -webkit-overflow-scrolling: touch;
   }
   
   .logo-upload-area {
       transform: none;
   }
   
   .logo-upload-area:hover {
       transform: none;
   }
}

/* Print Styles */
@media print {
   .page-btn, button, .swal2-container {
       display: none !important;
   }
   
   .location-table-container {
       overflow: visible !important;
   }
   
   .location-row:hover {
       background-color: transparent !important;
   }
}

/* High Contrast Mode */
@media (prefers-contrast: high) {
   .page-btn {
       border-width: 2px;
   }
   
   .page-btn.active {
       border-width: 3px;
   }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
   * {
       animation-duration: 0.01ms !important;
       animation-iteration-count: 1 !important;
       transition-duration: 0.01ms !important;
   }
}

/* Tooltip Styles */
.tooltip {
   position: relative;
}

.tooltip:hover::after {
   content: attr(data-tooltip);
   position: absolute;
   bottom: 100%;
   left: 50%;
   transform: translateX(-50%);
   background: rgba(0, 0, 0, 0.8);
   color: white;
   padding: 0.5rem;
   border-radius: 0.25rem;
   font-size: 0.75rem;
   white-space: nowrap;
   z-index: 1000;
   pointer-events: none;
   opacity: 0;
   animation: fadeInTooltip 0.2s ease-in-out forwards;
}

@keyframes fadeInTooltip {
   from { opacity: 0; transform: translateX(-50%) translateY(5px); }
   to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

/* Dark Mode Support */
@media (prefers-color-scheme: dark) {
   .dark-mode .page-btn {
       @apply bg-gray-800 border-gray-600 text-gray-300;
   }
   
   .dark-mode .page-btn.active {
       @apply bg-indigo-500 border-indigo-500;
   }
}

/* Accessibility Improvements */
.sr-only {
   position: absolute;
   width: 1px;
   height: 1px;
   padding: 0;
   margin: -1px;
   overflow: hidden;
   clip: rect(0, 0, 0, 0);
   white-space: nowrap;
   border: 0;
}

/* Focus indicators for keyboard navigation */
.keyboard-focus:focus {
   outline: 2px solid #4f46e5;
   outline-offset: 2px;
}

/* Container queries (for modern browsers) */
@container (max-width: 768px) {
   .container-responsive {
       flex-direction: column;
   }
}

/* Custom scrollbar for webkit browsers */
::-webkit-scrollbar {
   width: 8px;
   height: 8px;
}

::-webkit-scrollbar-track {
   background: #f1f5f9;
   border-radius: 4px;
}

::-webkit-scrollbar-thumb {
   background: #cbd5e1;
   border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
   background: #94a3b8;
}

/* Firefox scrollbar styling */
* {
   scrollbar-width: thin;
   scrollbar-color: #cbd5e1 #f1f5f9;
}
</style>
`;

// เพิ่ม styles ลงใน head ของ document
if (!document.getElementById('location-ui-styles')) {
   const styleElement = document.createElement('style');
   styleElement.id = 'location-ui-styles';
   styleElement.innerHTML = locationUIStyles;
   document.head.appendChild(styleElement);
}

// ===========================================
// FINAL INITIALIZATION
// ===========================================

console.log('🎨 Location UI Styles loaded successfully');
console.log('📍 Location Management System ready');
console.log('✨ Enhanced with beautiful animations and responsive design');
console.log('🖼️ Logo upload system ready');
console.log('🚀 All features loaded:');
console.log('   - Pagination (20 items per page)');
console.log('   - Advanced search and filtering');
console.log('   - Bulk operations');
console.log('   - Import/Export CSV');
console.log('   - Real-time validation');
console.log('   - Logo management');
console.log('   - PWA support');
console.log('   - Accessibility features');
console.log('   - Mobile responsive design');
console.log('   - Error handling and timeout protection');
console.log('   - Beautiful animations and transitions');
console.log('   - Modal state management');

// Export functions for global access
window.LocationUI = {
   // Core functions
   loadLocationsData,
   displayLocationsData,
   
   // Modal functions
   showAddLocationModal,
   editLocation,
   deleteLocation,
   
   // Import/Export
   showImportLocationModal,
   exportLocations,
   
   // Filters and search
   filterLocations,
   clearAllFilters,
   
   // Pagination
   goToLocationsPage,
   changeLocationsPage,
   
   // Bulk operations
   deleteSelectedLocations,
   clearSelection,
   
   // Logo management
   handleLogoUpload,
   removeLogo,
   updateMainLogo,
   
   // Config management
   loadSystemConfig,
   handleConfigSubmit,
   resetConfigForm,
   
   // Utilities
   formatThaiDate,
   escapeHtml,
   debounce,
   forceCloseSwal
};

</script>