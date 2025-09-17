// ===========================================
// LOCATIONS.GS - จัดการข้อมูลสถานที่
// ===========================================

// ===========================================
// LOCATION MANAGEMENT FUNCTIONS
// ===========================================

function getLocations(sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_config') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const locations = readJsonFromSheet('Locations', loc => loc.active === true);
    return { success: true, data: locations };
  } catch (error) {
    console.error('Get locations error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการดึงข้อมูลสถานที่' };
  }
}

function addLocation(locationData, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_config') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    // ตรวจสอบข้อมูลที่จำเป็น
    if (!locationData.building || !locationData.location) {
      return { success: false, message: 'กรุณาระบุชื่ออาคารและสถานที่' };
    }
    
    // ตรวจสอบข้อมูลซ้ำ
    const existingLocations = readJsonFromSheet('Locations', loc => 
      loc.building === locationData.building && loc.location === locationData.location && loc.active === true
    );
    
    if (existingLocations.length > 0) {
      return { success: false, message: 'สถานที่นี้มีอยู่ในระบบแล้ว' };
    }
    
    // สร้างข้อมูลสถานที่ใหม่
    const newLocation = {
      id: Utilities.getUuid(),
      building: locationData.building.trim(),
      location: locationData.location.trim(),
      description: locationData.description || '',
      active: true,
      created_at: new Date().toISOString(),
      created_by: session.username,
      updated_at: new Date().toISOString(),
      updated_by: session.username
    };
    
    // บันทึกลงในฐานข้อมูล
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Locations');
    sheet.appendRow([JSON.stringify(newLocation)]);
    
    return { success: true, message: 'เพิ่มสถานที่สำเร็จ', data: newLocation };
  } catch (error) {
    console.error('Add location error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการเพิ่มสถานที่' };
  }
}

function updateLocation(locationId, locationData, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_config') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    // ค้นหาสถานที่ที่จะแก้ไข
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Locations');
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      try {
        const location = JSON.parse(data[i][0]);
        if (location.id === locationId) {
          // อัพเดทข้อมูล
          const updatedLocation = {
            ...location,
            building: locationData.building.trim(),
            location: locationData.location.trim(),
            description: locationData.description || '',
            active: locationData.active !== undefined ? locationData.active : location.active,
            updated_at: new Date().toISOString(),
            updated_by: session.username
          };
          
          sheet.getRange(i + 1, 1).setValue(JSON.stringify(updatedLocation));
          return { success: true, message: 'อัพเดทสถานที่สำเร็จ', data: updatedLocation };
        }
      } catch (parseError) {
        console.error('Parse error for row', i, parseError);
        continue;
      }
    }
    
    return { success: false, message: 'ไม่พบสถานที่ที่ต้องการแก้ไข' };
  } catch (error) {
    console.error('Update location error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการแก้ไขสถานที่' };
  }
}

function deleteLocation(locationId, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_config') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    // ค้นหาสถานที่ที่จะลบ
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Locations');
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      try {
        const location = JSON.parse(data[i][0]);
        if (location.id === locationId) {
          // ทำการ soft delete (เปลี่ยน active เป็น false)
          const updatedLocation = {
            ...location,
            active: false,
            updated_at: new Date().toISOString(),
            updated_by: session.username
          };
          
          sheet.getRange(i + 1, 1).setValue(JSON.stringify(updatedLocation));
          return { success: true, message: 'ลบสถานที่สำเร็จ' };
        }
      } catch (parseError) {
        console.error('Parse error for row', i, parseError);
        continue;
      }
    }
    
    return { success: false, message: 'ไม่พบสถานที่ที่ต้องการลบ' };
  } catch (error) {
    console.error('Delete location error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการลบสถานที่' };
  }
}

function getLocationStatistics(sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'view_reports') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const locations = readJsonFromSheet('Locations', loc => loc.active === true);
    const records = readJsonFromSheet('Data');
    
    // สร้างสถิติการใช้งานสถานที่
    const locationStats = {};
    
    locations.forEach(loc => {
      const locationKey = `${loc.building} - ${loc.location}`;
      locationStats[locationKey] = {
        total: 0,
        waiting: 0,
        onsite: 0,
        completed: 0,
        lastUsed: null
      };
    });
    
    records.forEach(record => {
      const locationKey = `${record.building} - ${record.location}`;
      if (locationStats[locationKey]) {
        locationStats[locationKey].total++;
        
        switch (record.status) {
          case 'รอดำเนินการ':
            locationStats[locationKey].waiting++;
            break;
          case 'กำลังดำเนินการ':
            locationStats[locationKey].onsite++;
            break;
          case 'เสร็จสิ้น':
            locationStats[locationKey].completed++;
            break;
        }
        
        // อัพเดทวันที่ใช้งานล่าสุด
        if (!locationStats[locationKey].lastUsed || 
            new Date(record.created_at) > new Date(locationStats[locationKey].lastUsed)) {
          locationStats[locationKey].lastUsed = record.created_at;
        }
      }
    });
    
    return { 
      success: true, 
      data: {
        locations: locations,
        statistics: locationStats,
        totalLocations: locations.length,
        totalRecords: records.length
      }
    };
  } catch (error) {
    console.error('Get location statistics error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการดึงสถิติสถานที่' };
  }
}

// ===========================================
// LOCATION IMPORT/EXPORT FUNCTIONS
// ===========================================

function importLocationsFromCSV(csvData, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_config') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const lines = csvData.split('\n');
    const header = lines[0].split(',');
    
    if (header.length < 2 || !header.includes('building') || !header.includes('location')) {
      return { success: false, message: 'รูปแบบ CSV ไม่ถูกต้อง ต้องมีคอลัมน์ building และ location' };
    }
    
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Locations');
    let imported = 0;
    let skipped = 0;
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      if (values.length < 2) continue;
      
      const building = values[0].trim();
      const location = values[1].trim();
      
      if (!building || !location) {
        skipped++;
        continue;
      }
      
      // ตรวจสอบข้อมูลซ้ำ
      const existingLocations = readJsonFromSheet('Locations', loc => 
        loc.building === building && loc.location === location && loc.active === true
      );
      
      if (existingLocations.length > 0) {
        skipped++;
        continue;
      }
      
      // สร้างข้อมูลสถานที่ใหม่
      const newLocation = {
        id: Utilities.getUuid(),
        building: building,
        location: location,
        description: values[2] || '',
        active: true,
        created_at: new Date().toISOString(),
        created_by: session.username,
        updated_at: new Date().toISOString(),
        updated_by: session.username
      };
      
      sheet.appendRow([JSON.stringify(newLocation)]);
      imported++;
    }
    
    return { 
      success: true, 
      message: `นำเข้าข้อมูลสำเร็จ ${imported} รายการ, ข้าม ${skipped} รายการ`,
      data: { imported, skipped }
    };
  } catch (error) {
    console.error('Import locations error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการนำเข้าข้อมูล' };
  }
}

function exportLocationsToCSV(sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'view_reports') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const locations = readJsonFromSheet('Locations', loc => loc.active === true);
    
    let csvContent = 'building,location,description,created_at,updated_at\n';
    
    locations.forEach(loc => {
      csvContent += `"${loc.building}","${loc.location}","${loc.description || ''}","${loc.created_at}","${loc.updated_at}"\n`;
    });
    
    return { success: true, data: csvContent };
  } catch (error) {
    console.error('Export locations error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการส่งออกข้อมูล' };
  }
}