// ===========================================
// MAIN CONFIGURATION & INITIALIZATION
// ===========================================

const CONFIG = {
  APP_NAME: "ระบบแจ้งซ้อม",
  TELEGRAM_BOT_TOKEN: "7728353467:AAGueMZJMByJQMUXJzhchXjl1W82nZfrlBc",
  TELEGRAM_CHAT_ID: "-4727251044",
  SESSION_TIMEOUT: 2 * 60 * 60 * 1000, // 2 hours
  ADMIN_USERS: {
    "admin": "admin123",
    "fms": "fms456",
    "manager": "manager789"
  },
  USER_ROLES: {
    "admin": { name: "ผู้ดูแลระบบ", permissions: ["all"] },
    "fms": { name: "ผู้จัดการสิ่งอำนวยความสะดวก", permissions: ["view_all", "update_records", "view_reports"] },
    "manager": { name: "ผู้จัดการ", permissions: ["view_reports", "view_dashboard", "manage_config"] }
  }
};


function migrateOldUsers() {
  try {
    console.log('Starting user migration...');
    
    // อ่านข้อมูลผู้ใช้ปัจจุบัน
    const users = readJsonFromSheet('Users');
    console.log('Current users:', users.length);
    
    // ถ้าไม่มีผู้ใช้เลย ให้สร้างใหม่
    if (users.length === 0) {
      console.log('No users found, creating default users...');
      
      Object.keys(CONFIG.ADMIN_USERS).forEach(username => {
        const userData = {
          id: Utilities.getUuid(),
          username: username,
          password: CONFIG.ADMIN_USERS[username],
          role: username,
          name: CONFIG.USER_ROLES[username] ? CONFIG.USER_ROLES[username].name : username,
          permissions: CONFIG.USER_ROLES[username] ? CONFIG.USER_ROLES[username].permissions : ['all'],
          active: true,
          last_login: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        writeJsonToSheet('Users', userData);
        console.log('Created user:', username);
      });
      
      return { success: true, message: 'Created default users' };
    }
    
    // อัพเดทผู้ใช้ที่มีอยู่แล้วให้มี permissions
    let updated = 0;
    users.forEach(user => {
      let needsUpdate = false;
      const updateData = {};
      
      // เพิ่ม permissions ถ้าไม่มี
      if (!user.permissions || !Array.isArray(user.permissions)) {
        if (CONFIG.USER_ROLES[user.role]) {
          updateData.permissions = CONFIG.USER_ROLES[user.role].permissions;
          needsUpdate = true;
        } else {
          // ถ้าไม่รู้จัก role ให้ permissions พื้นฐาน
          updateData.permissions = ['view_all', 'update_records'];
          needsUpdate = true;
        }
      }
      
      // เพิ่ม name ถ้าไม่มี
      if (!user.name) {
        if (CONFIG.USER_ROLES[user.role]) {
          updateData.name = CONFIG.USER_ROLES[user.role].name;
        } else {
          updateData.name = user.username;
        }
        needsUpdate = true;
      }
      
      // เพิ่ม active ถ้าไม่มี
      if (user.active === undefined) {
        updateData.active = true;
        needsUpdate = true;
      }
      
      if (needsUpdate) {
        updateJsonInSheet('Users', user.id, updateData);
        updated++;
        console.log('Updated user:', user.username, updateData);
      }
    });
    
    return { 
      success: true, 
      message: `Migration completed. Updated ${updated} users.`,
      updated: updated
    };
    
  } catch (error) {
    console.error('Migration error:', error);
    return { success: false, message: error.toString() };
  }
}


// ===========================================
// SHEET INITIALIZATION - ใช้ JSON FORMAT (แก้ไข)
// ===========================================

function initializeSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const sheetNames = sheets.map(sheet => sheet.getName());
  
  // สร้าง sheet Config ถ้ายังไม่มี
  if (sheetNames.indexOf('Config') === -1) {
    const configSheet = ss.insertSheet('Config');
    configSheet.appendRow(['config_json']);
    configSheet.appendRow([JSON.stringify({
      app_name: CONFIG.APP_NAME,
      telegram_bot_token: CONFIG.TELEGRAM_BOT_TOKEN,
      telegram_chat_id: CONFIG.TELEGRAM_CHAT_ID,
      folder_id: '',
      notification_enabled: true,
      app_version: '2.0',
      maintenance_mode: false,
      session_timeout: CONFIG.SESSION_TIMEOUT,
      email_notifications: false,
      email_list: '',
      auto_assign: false,
      work_hours: '08:00-17:00',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })]);
  }

  // สร้าง sheet Data (สำหรับเก็บข้อมูลการแจ้งปัญหา)
  if (sheetNames.indexOf('Data') === -1) {
    const dataSheet = ss.insertSheet('Data');
    dataSheet.appendRow(['data_json']);
  }

  // สร้าง sheet Locations (สำหรับเก็บข้อมูลสถานที่)
  if (sheetNames.indexOf('Locations') === -1) {
    const locationsSheet = ss.insertSheet('Locations');
    locationsSheet.appendRow(['location_json']);
    
    // เพิ่มข้อมูลสถานที่
    const locationData = getLocationData();
    locationData.forEach(location => {
      const locationRecord = {
        id: Utilities.getUuid(),
        building: location[0],
        location: location[1],
        active: true,
        created_at: new Date().toISOString()
      };
      locationsSheet.appendRow([JSON.stringify(locationRecord)]);
    });
  }

  // สร้าง sheet Sessions (สำหรับเก็บ admin sessions)
  if (sheetNames.indexOf('Sessions') === -1) {
    const sessionsSheet = ss.insertSheet('Sessions');
    sessionsSheet.appendRow(['session_json']);
  }

  // สร้าง sheet Reviews (สำหรับเก็บการให้คะแนน)
  if (sheetNames.indexOf('Reviews') === -1) {
    const reviewsSheet = ss.insertSheet('Reviews');
    reviewsSheet.appendRow(['review_json']);
  }

  // สร้าง sheet Errors (สำหรับเก็บ error logs)
  if (sheetNames.indexOf('Errors') === -1) {
    const errorsSheet = ss.insertSheet('Errors');
    errorsSheet.appendRow(['error_json']);
  }

  // สร้าง sheet Users (สำหรับเก็บข้อมูลผู้ใช้)
  if (sheetNames.indexOf('Users') === -1) {
    const usersSheet = ss.insertSheet('Users');
    usersSheet.appendRow(['user_json']);
    
    // เพิ่มผู้ใช้เริ่มต้นทันที (ไม่ใช้ setTimeout)
    try {
      Object.keys(CONFIG.ADMIN_USERS).forEach(username => {
        const userData = {
          id: Utilities.getUuid(),
          username: username,
          password: CONFIG.ADMIN_USERS[username],
          role: username,
          name: CONFIG.USER_ROLES[username].name,
          permissions: CONFIG.USER_ROLES[username].permissions,
          active: true,
          last_login: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        usersSheet.appendRow([JSON.stringify(userData)]);
        console.log('Created default user:', username);
      });
    } catch (error) {
      console.error('Error creating default users:', error);
    }
  } else {
    // ถ้า Users sheet มีอยู่แล้ว ให้ตรวจสอบและ migrate
    try {
      const migrationResult = migrateOldUsers();
      console.log('Migration result:', migrationResult);
    } catch (error) {
      console.error('Migration error:', error);
    }
  }

  return {
    status: 'success',
    message: 'สร้าง sheets ทั้งหมดเรียบร้อยแล้ว'
  };
}

// ===========================================
// TESTING & MIGRATION FUNCTIONS - ใหม่
// ===========================================

function testMigration() {
  console.log('=== Testing Migration ===');
  const result = migrateOldUsers();
  console.log('Migration result:', result);
  return result;
}

function testPermissions() {
  console.log('=== Testing Permissions ===');
  
  const testUsers = ['admin', 'fms', 'manager'];
  const testPermissions = ['all', 'view_all', 'update_records', 'view_reports', 'manage_users'];
  
  testUsers.forEach(username => {
    console.log(`\nTesting user: ${username}`);
    testPermissions.forEach(permission => {
      const hasAccess = hasPermission(username, permission);
      console.log(`  ${permission}: ${hasAccess}`);
    });
  });
}

function createTestSession() {
  console.log('=== Creating Test Session ===');
  
  const result = adminLogin('admin', 'admin123');
  console.log('Login result:', result);
  
  if (result.success) {
    console.log('Testing getAllRecords with session:', result.sessionId);
    const recordsResult = getAllRecords(result.sessionId);
    console.log('Records result:', recordsResult);
  }
  
  return result;
}

function resetUserDatabase() {
  console.log('=== Resetting User Database ===');
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Users');
    
    if (sheet) {
      // ลบข้อมูลทั้งหมดยกเว้น header
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        sheet.deleteRows(2, lastRow - 1);
      }
      
      // สร้างผู้ใช้ใหม่
      Object.keys(CONFIG.ADMIN_USERS).forEach(username => {
        const userData = {
          id: Utilities.getUuid(),
          username: username,
          password: CONFIG.ADMIN_USERS[username],
          role: username,
          name: CONFIG.USER_ROLES[username].name,
          permissions: CONFIG.USER_ROLES[username].permissions,
          active: true,
          last_login: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        sheet.appendRow([JSON.stringify(userData)]);
        console.log('Created user:', username, 'with permissions:', userData.permissions);
      });
      
      return { success: true, message: 'User database reset successfully' };
    } else {
      return { success: false, message: 'Users sheet not found' };
    }
    
  } catch (error) {
    console.error('Reset error:', error);
    return { success: false, message: error.toString() };
  }
}

function debugUserData() {
  console.log('=== Debug User Data ===');
  
  const users = readJsonFromSheet('Users');
  console.log('Total users:', users.length);
  
  users.forEach((user, index) => {
    console.log(`\nUser ${index + 1}:`, {
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
      permissions: user.permissions,
      active: user.active
    });
  });
  
  return users;
}

// ===========================================
// JSON HELPER FUNCTIONS
// ===========================================

function writeJsonToSheet(sheetName, jsonData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      throw new Error(`Sheet ${sheetName} not found`);
    }
    
    sheet.appendRow([JSON.stringify(jsonData)]);
    return { success: true };
  } catch (error) {
    console.error('Write JSON error:', error);
    return { success: false, error: error.toString() };
  }
}

function readJsonFromSheet(sheetName, filterFn = null) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      return [];
    }
    
    const data = sheet.getDataRange().getValues();
    const jsonData = [];
    
    for (let i = 1; i < data.length; i++) { // Skip header
      try {
        const jsonStr = data[i][0];
        if (jsonStr && jsonStr.trim() !== '') {
          const parsed = JSON.parse(jsonStr);
          if (!filterFn || filterFn(parsed)) {
            jsonData.push(parsed);
          }
        }
      } catch (parseError) {
        console.error('JSON parse error at row', i, ':', parseError);
      }
    }
    
    return jsonData;
  } catch (error) {
    console.error('Read JSON error:', error);
    return [];
  }
}

function updateJsonInSheet(sheetName, id, updateData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      return { success: false, message: `Sheet ${sheetName} not found` };
    }
    
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      try {
        const jsonStr = data[i][0];
        if (jsonStr && jsonStr.trim() !== '') {
          const parsed = JSON.parse(jsonStr);
          if (parsed.id === id) {
            // อัพเดทข้อมูล
            const updatedData = { ...parsed, ...updateData, updated_at: new Date().toISOString() };
            sheet.getRange(i + 1, 1).setValue(JSON.stringify(updatedData));
            return { success: true, data: updatedData };
          }
        }
      } catch (parseError) {
        console.error('JSON parse error at row', i, ':', parseError);
      }
    }
    
    return { success: false, message: 'Record not found' };
  } catch (error) {
    console.error('Update JSON error:', error);
    return { success: false, message: error.toString() };
  }
}

function getConfigValue(key) {
  try {
    const configs = readJsonFromSheet('Config');
    if (configs.length > 0) {
      return configs[0][key] || null;
    }
    return null;
  } catch (error) {
    console.error('Get config error:', error);
    return null;
  }
}

function updateConfigValue(key, value) {
  try {
    const configs = readJsonFromSheet('Config');
    if (configs.length > 0) {
      const config = configs[0];
      config[key] = value;
      config.updated_at = new Date().toISOString();
      
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName('Config');
      sheet.getRange(2, 1).setValue(JSON.stringify(config));
      
      return { success: true };
    }
    return { success: false, message: 'Config not found' };
  } catch (error) {
    console.error('Update config error:', error);
    return { success: false, message: error.toString() };
  }
}

// ===========================================
// USER MANAGEMENT FUNCTIONS - ใหม่
// ===========================================

function getAllUsers(sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_users') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const users = readJsonFromSheet('Users');
    // ไม่ส่งรหัสผ่านกลับไป
    const safeUsers = users.map(user => {
      const { password, ...safeUser } = user;
      return safeUser;
    });
    
    return { success: true, data: safeUsers };
  } catch (error) {
    console.error('Get all users error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้' };
  }
}

function addUser(userData, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_users') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    // ตรวจสอบว่า username ซ้ำหรือไม่
    const existingUsers = readJsonFromSheet('Users', user => user.username === userData.username);
    if (existingUsers.length > 0) {
      return { success: false, message: 'ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว' };
    }
    
    const newUser = {
      id: Utilities.getUuid(),
      username: userData.username,
      password: userData.password,
      role: userData.role,
      name: userData.name,
      permissions: userData.permissions || [],
      active: true,
      last_login: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    const result = writeJsonToSheet('Users', newUser);
    if (result.success) {
      return { success: true, message: 'เพิ่มผู้ใช้สำเร็จ' };
    } else {
      return { success: false, message: 'เกิดข้อผิดพลาดในการเพิ่มผู้ใช้' };
    }
  } catch (error) {
    console.error('Add user error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการเพิ่มผู้ใช้' };
  }
}

// เพิ่มในส่วน USER MANAGEMENT FUNCTIONS
function updateUser(userId, userData, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_users') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    // ตรวจสอบว่าชื่อผู้ใช้ซ้ำหรือไม่ (ยกเว้นผู้ใช้ปัจจุบัน)
    const existingUsers = readJsonFromSheet('Users', user => 
      user.username === userData.username && user.id !== userId);
    
    if (existingUsers.length > 0) {
      return { success: false, message: 'ชื่อผู้ใช้นี้มีอยู่แล้ว' };
    }
    
    // อัพเดทข้อมูลผู้ใช้
    const updatedData = {
      ...userData,
      id: userId,
      updated_at: new Date().toISOString(),
      updated_by: session.username
    };
    
    const result = updateJsonInSheet('Users', userId, updatedData);
    
    if (result.success) {
      console.log('User updated successfully:', userId);
      return { success: true, message: 'อัพเดทผู้ใช้สำเร็จ' };
    } else {
      return { success: false, message: 'ไม่พบผู้ใช้ที่ต้องการอัพเดท' };
    }
  } catch (error) {
    console.error('Update user error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการอัพเดทผู้ใช้' };
  }
}

function getUserById(userId, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_users') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const users = readJsonFromSheet('Users', user => user.id === userId);
    
    if (users.length > 0) {
      const { password, ...safeUser } = users[0];
      return { success: true, data: safeUser };
    } else {
      return { success: false, message: 'ไม่พบผู้ใช้' };
    }
  } catch (error) {
    console.error('Get user by ID error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้' };
  }
}

// เพิ่มใน code.gs
function getSystemConfigPublic() {
  try {
    const configs = readJsonFromSheet('Config');
    if (configs.length > 0) {
      const config = configs[0];
      return { 
        success: true, 
        data: {
          app_name: config.app_name,
          logo_data: config.logo_data,
          logo_filename: config.logo_filename,
          logo_type: config.logo_type
        }
      };
    } else {
      return { success: false, message: 'ไม่พบการตั้งค่าระบบ' };
    }
  } catch (error) {
    console.error('Get public config error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการดึงการตั้งค่า' };
  }
}


function deleteUser(userId, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_users') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const result = deleteJsonFromSheet('Users', userId);
    if (result.success) {
      return { success: true, message: 'ลบผู้ใช้สำเร็จ' };
    } else {
      return { success: false, message: 'ไม่พบผู้ใช้ที่ต้องการลบ' };
    }
  } catch (error) {
    console.error('Delete user error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการลบผู้ใช้' };
  }
}

function hasPermission(username, permission) {
  try {
    const users = readJsonFromSheet('Users', user => user.username === username && user.active !== false);
    
    if (users.length === 0) {
      // ถ้าไม่พบผู้ใช้ในฐานข้อมูล ให้ตรวจสอบจาก CONFIG เดิม
      if (CONFIG.ADMIN_USERS[username]) {
        console.log('User not in database, allowing legacy admin access for:', username);
        return true; // ให้สิทธิ์แอดมินเต็ม
      }
      console.log('User not found:', username);
      return false;
    }
    
    const user = users[0];
    
    // ถ้าไม่มี permissions ให้ permissions ตาม role
    if (!user.permissions || !Array.isArray(user.permissions)) {
      console.log('User has no permissions array, checking role for:', username);
      
      // ให้สิทธิ์ตาม role
      if (user.role === 'admin') {
        return true; // admin ได้ทุกอย่าง
      } else if (user.role === 'fms') {
        return ['view_all', 'update_records', 'view_reports', 'view_dashboard'].includes(permission);
      } else if (user.role === 'manager') {
        return ['view_reports', 'view_dashboard', 'manage_config'].includes(permission);
      } else {
        return ['view_all', 'update_records'].includes(permission);
      }
    }
    
    const hasAccess = user.permissions.includes('all') || user.permissions.includes(permission);
    console.log(`Permission check for ${username}: ${permission} = ${hasAccess}`);
    return hasAccess;
    
  } catch (error) {
    console.error('Permission check error:', error);
    // fallback: ถ้าเกิดข้อผิดพลาด และเป็น admin เดิม ให้ผ่าน
    if (CONFIG.ADMIN_USERS[username]) {
      console.log('Error fallback: allowing legacy admin access for:', username);
      return true;
    }
    return false;
  }
}

// ===========================================
// EMERGENCY FIX FUNCTIONS - ใหม่
// ===========================================

function emergencyPermissionFix() {
  console.log('=== Emergency Permission Fix ===');
  
  try {
    // 1. ตรวจสอบ Users sheet
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const usersSheet = ss.getSheetByName('Users');
    
    if (!usersSheet) {
      console.log('Users sheet not found, creating...');
      const newSheet = ss.insertSheet('Users');
      newSheet.appendRow(['user_json']);
    }
    
    // 2. ล้างข้อมูลเก่าและสร้างใหม่
    const users = readJsonFromSheet('Users');
    console.log('Current users count:', users.length);
    
    // ลบข้อมูลเก่า
    if (usersSheet.getLastRow() > 1) {
      usersSheet.deleteRows(2, usersSheet.getLastRow() - 1);
    }
    
    // สร้างผู้ใช้ใหม่
    Object.keys(CONFIG.ADMIN_USERS).forEach(username => {
      const userData = {
        id: Utilities.getUuid(),
        username: username,
        password: CONFIG.ADMIN_USERS[username],
        role: username,
        name: CONFIG.USER_ROLES[username].name,
        permissions: CONFIG.USER_ROLES[username].permissions,
        active: true,
        last_login: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      usersSheet.appendRow([JSON.stringify(userData)]);
      console.log('Created user:', username, 'with permissions:', userData.permissions);
    });
    
    // 3. ทดสอบ login
    const loginResult = adminLogin('admin', 'admin123');
    console.log('Test login result:', loginResult);
    
    // 4. ทดสอบ permissions
    const testPermissions = ['all', 'view_all', 'update_records', 'view_reports'];
    testPermissions.forEach(permission => {
      const hasAccess = hasPermission('admin', permission);
      console.log(`admin has ${permission}:`, hasAccess);
    });
    
    return {
      success: true,
      message: 'Emergency fix completed successfully',
      users_created: Object.keys(CONFIG.ADMIN_USERS).length,
      login_test: loginResult.success
    };
    
  } catch (error) {
    console.error('Emergency fix failed:', error);
    return {
      success: false,
      message: error.toString()
    };
  }
}

function quickTest() {
  console.log('=== Quick Test ===');
  
  // Test 1: Check users
  const users = readJsonFromSheet('Users');
  console.log('Users found:', users.length);
  users.forEach(user => {
    console.log(`User: ${user.username}, Role: ${user.role}, Permissions:`, user.permissions);
  });
  
  // Test 2: Test login
  const loginResult = adminLogin('admin', 'admin123');
  console.log('Login result:', loginResult);
  
  // Test 3: Test permissions
  if (loginResult.success) {
    const recordsResult = getAllRecords(loginResult.sessionId);
    console.log('getAllRecords result:', recordsResult);
  }
  
  return {
    users_count: users.length,
    login_success: loginResult.success,
    ready: users.length > 0 && loginResult.success
  };
}

// ฟังก์ชันสำหรับรีเซ็ตระบบทั้งหมด
function resetEntireSystem() {
  console.log('=== Resetting Entire System ===');
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // ลบ sheets ที่มีปัญหา
    const problematicSheets = ['Users', 'Sessions'];
    problematicSheets.forEach(sheetName => {
      const sheet = ss.getSheetByName(sheetName);
      if (sheet) {
        ss.deleteSheet(sheet);
        console.log('Deleted sheet:', sheetName);
      }
    });
    
    // สร้างใหม่
    const result = initializeSheets();
    console.log('Initialize result:', result);
    
    // ทดสอบ
    const testResult = quickTest();
    console.log('Test result:', testResult);
    
    return {
      success: true,
      message: 'System reset completed',
      test_result: testResult
    };
    
  } catch (error) {
    console.error('System reset failed:', error);
    return {
      success: false,
      message: error.toString()
    };
  }
}

// ===========================================
// REPORTS AND DASHBOARD FUNCTIONS - ใหม่
// ===========================================

function getDashboardData(sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'view_dashboard') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const records = readJsonFromSheet('Data');
    const reviews = readJsonFromSheet('Reviews');
    
    // สถิติพื้นฐาน
    const stats = {
      total: records.length,
      waiting: records.filter(r => r.status === '🟠รอดำเนินการ').length,
      inProgress: records.filter(r => r.status === '🔵สำรวจหน้างาน/แก้ไข').length,
      completed: records.filter(r => r.status === '🟢จบงาน').length
    };
    
    // สถิติตามประเภทปัญหา
    const problemTypes = {};
    records.forEach(record => {
      if (record.subject) {
        problemTypes[record.subject] = (problemTypes[record.subject] || 0) + 1;
      }
    });
    
    // สถิติตามอาคาร
    const buildingStats = {};
    records.forEach(record => {
      if (record.building) {
        buildingStats[record.building] = (buildingStats[record.building] || 0) + 1;
      }
    });
    
    // สถิติการให้คะแนน
    const ratingStats = {
      average: 0,
      total: reviews.length,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    };
    
    if (reviews.length > 0) {
      let totalRating = 0;
      reviews.forEach(review => {
        totalRating += review.rating;
        ratingStats.distribution[review.rating]++;
      });
      ratingStats.average = (totalRating / reviews.length).toFixed(1);
    }
    
    // สถิติรายเดือน (3 เดือนล่าสุด)
    const monthlyStats = {};
    const currentDate = new Date();
    for (let i = 2; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const monthKey = date.toISOString().substring(0, 7); // YYYY-MM
      monthlyStats[monthKey] = {
        total: 0,
        completed: 0,
        avgRating: 0
      };
    }
    
    records.forEach(record => {
      const recordMonth = record.created_at.substring(0, 7);
      if (monthlyStats[recordMonth]) {
        monthlyStats[recordMonth].total++;
        if (record.status === '🟢จบงาน') {
          monthlyStats[recordMonth].completed++;
        }
      }
    });
    
    // เวลาการตอบสนองเฉลี่ย
    const responseTimeStats = calculateResponseTime(records);
    
    return {
      success: true,
      data: {
        stats,
        problemTypes,
        buildingStats,
        ratingStats,
        monthlyStats,
        responseTimeStats,
        recentRecords: records.slice(-10).reverse() // 10 รายการล่าสุด
      }
    };
    
  } catch (error) {
    console.error('Get dashboard data error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการดึงข้อมูลแดชบอร์ด' };
  }
}

function getReportData(reportType, dateFrom, dateTo, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'view_reports') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const records = readJsonFromSheet('Data');
    const reviews = readJsonFromSheet('Reviews');
    
    // กรองข้อมูลตามวันที่
    const filteredRecords = records.filter(record => {
      const recordDate = new Date(record.created_at);
      const fromDate = new Date(dateFrom);
      const toDate = new Date(dateTo);
      return recordDate >= fromDate && recordDate <= toDate;
    });
    
    let reportData = {};
    
    switch (reportType) {
      case 'summary':
        reportData = generateSummaryReport(filteredRecords, reviews);
        break;
      case 'performance':
        reportData = generatePerformanceReport(filteredRecords, reviews);
        break;
      case 'satisfaction':
        reportData = generateSatisfactionReport(filteredRecords, reviews);
        break;
      case 'location':
        reportData = generateLocationReport(filteredRecords);
        break;
      default:
        return { success: false, message: 'ประเภทรายงานไม่ถูกต้อง' };
    }
    
    return {
      success: true,
      data: reportData
    };
    
  } catch (error) {
    console.error('Get report data error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการสร้างรายงาน' };
  }
}

function generateSummaryReport(records, reviews) {
  return {
    total: records.length,
    completed: records.filter(r => r.status === '🟢จบงาน').length,
    pending: records.filter(r => r.status === '🟠รอดำเนินการ').length,
    inProgress: records.filter(r => r.status === '🔵สำรวจหน้างาน/แก้ไข').length,
    averageRating: reviews.length > 0 ? 
      (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : 0,
    responseTime: calculateResponseTime(records),
    records: records
  };
}

function generatePerformanceReport(records, reviews) {
  const completed = records.filter(r => r.status === '🟢จบงาน');
  const responseTime = calculateResponseTime(completed);
  
  // วิเคราะห์ประสิทธิภาพตามประเภทปัญหา
  const typePerformance = {};
  records.forEach(record => {
    if (!typePerformance[record.subject]) {
      typePerformance[record.subject] = {
        total: 0,
        completed: 0,
        avgResponseTime: 0
      };
    }
    typePerformance[record.subject].total++;
    if (record.status === '🟢จบงาน') {
      typePerformance[record.subject].completed++;
    }
  });
  
  return {
    totalCompleted: completed.length,
    completionRate: records.length > 0 ? ((completed.length / records.length) * 100).toFixed(1) : 0,
    averageResponseTime: responseTime.average,
    typePerformance: typePerformance,
    records: completed
  };
}

function generateSatisfactionReport(records, reviews) {
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalRating = 0;
  
  reviews.forEach(review => {
    ratingDistribution[review.rating]++;
    totalRating += review.rating;
  });
  
  const averageRating = reviews.length > 0 ? (totalRating / reviews.length).toFixed(1) : 0;
  
  return {
    totalReviews: reviews.length,
    averageRating: averageRating,
    ratingDistribution: ratingDistribution,
    satisfaction: averageRating >= 4 ? 'ดีมาก' : averageRating >= 3 ? 'ดี' : 'ต้องปรับปรุง',
    reviews: reviews
  };
}

function generateLocationReport(records) {
  const locationStats = {};
  
  records.forEach(record => {
    const key = `${record.building} - ${record.location}`;
    if (!locationStats[key]) {
      locationStats[key] = {
        total: 0,
        completed: 0,
        pending: 0,
        inProgress: 0
      };
    }
    
    locationStats[key].total++;
    
    switch (record.status) {
      case '🟢จบงาน':
        locationStats[key].completed++;
        break;
      case '🟠รอดำเนินการ':
        locationStats[key].pending++;
        break;
      case '🔵สำรวจหน้างาน/แก้ไข':
        locationStats[key].inProgress++;
        break;
    }
  });
  
  return {
    locationStats: locationStats,
    totalLocations: Object.keys(locationStats).length,
    records: records
  };
}

function calculateResponseTime(records) {
  const completedRecords = records.filter(r => r.status === '🟢จบงาน' && r.date_admin);
  
  if (completedRecords.length === 0) {
    return { average: 0, total: 0 };
  }
  
  let totalHours = 0;
  let validRecords = 0;
  
  completedRecords.forEach(record => {
    try {
      const createdAt = new Date(record.created_at);
      const completedAt = new Date(record.date_admin);
      
      if (completedAt > createdAt) {
        const diffHours = (completedAt - createdAt) / (1000 * 60 * 60);
        totalHours += diffHours;
        validRecords++;
      }
    } catch (error) {
      console.error('Response time calculation error:', error);
    }
  });
  
  return {
    average: validRecords > 0 ? (totalHours / validRecords).toFixed(1) : 0,
    total: validRecords
  };
}

// ===========================================
// CONFIG MANAGEMENT FUNCTIONS - ใหม่
// ===========================================

function getSystemConfig(sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_config') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const configs = readJsonFromSheet('Config');
    if (configs.length > 0) {
      return { success: true, data: configs[0] };
    } else {
      return { success: false, message: 'ไม่พบการตั้งค่าระบบ' };
    }
  } catch (error) {
    console.error('Get system config error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการดึงการตั้งค่า' };
  }
}

function updateSystemConfig(configData, sessionId) {
  try {
    const session = validateSession(sessionId);
    if (!session.valid) {
      return { success: false, message: 'Session หมดอายุ' };
    }
    
    if (!hasPermission(session.username, 'manage_config') && !hasPermission(session.username, 'all')) {
      return { success: false, message: 'ไม่มีสิทธิ์เข้าถึง' };
    }
    
    const configs = readJsonFromSheet('Config');
    if (configs.length > 0) {
      const currentConfig = configs[0];
      
      // รวมข้อมูลโลโก้
      const updatedConfig = { 
        ...currentConfig, 
        ...configData, 
        updated_at: new Date().toISOString(),
        updated_by: session.username
      };
      
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName('Config');
      sheet.getRange(2, 1).setValue(JSON.stringify(updatedConfig));
      
      return { success: true, message: 'อัพเดทการตั้งค่าสำเร็จ' };
    } else {
      return { success: false, message: 'ไม่พบการตั้งค่าระบบ' };
    }
  } catch (error) {
    console.error('Update system config error:', error);
    return { success: false, message: 'เกิดข้อผิดพลาดในการอัพเดทการตั้งค่า' };
  }
}

// ===========================================
// DATA MANAGEMENT - ใช้ JSON FORMAT (เดิม + เพิ่ม permission check)
// ===========================================

function addRecord(obj) {
    try {
        // ตรวจสอบ folder ID
        const folderID = getConfigValue('folder_id');
        if (!folderID) {
            return { success: false, message: 'กรุณาตั้งค่า Folder ID ในการตั้งค่าระบบ' };
        }
        
        const folder = DriveApp.getFolderById(folderID);
        let fileUrl = '';
        
        // Upload image if provided
        if (obj.imagedata) {
            const datafile = Utilities.base64Decode(obj.imagedata);
            const blob = Utilities.newBlob(datafile, obj.filetype, obj.filename);
            const file = folder.createFile(blob);
            fileUrl = 'https://lh5.googleusercontent.com/d/' + file.getId();
        }
        
        // Generate unique ID
        const newId = generateUniqueId();
        
        // สร้างข้อมูล JSON - แก้ไขให้รองรับการไม่มีเบอร์โทร
        const recordData = {
            id: newId,
            subject: obj.subject,
            status: '🟠รอดำเนินการ',
            building: obj.building,
            location: obj.location,
            details: obj.details || '',
            tel: obj.tel || '', // อนุญาตให้เป็นค่าว่าง
            pic_before: fileUrl,
            pic_onsite: '',
            pic_after: '',
            details_admin: '',
            date_admin: '',
            accept_status: '',
            priority: obj.priority || 'ปกติ',
            assigned_to: '',
            trackable: !!obj.tel, // เพิ่มฟิลด์นี้เพื่อระบุว่าติดตามได้หรือไม่
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        // บันทึกข้อมูล
        const result = writeJsonToSheet('Data', recordData);
        if (!result.success) {
            return { success: false, message: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' };
        }
        
        // Send notification - ปรับข้อความแจ้งเตือน
        if (getConfigValue('notification_enabled')) {
            const message = `
🆕 มีการแจ้งปัญหาใหม่
รหัส: ${newId}
ประเภท: ${obj.subject}
อาคาร: ${obj.building}
สถานที่: ${obj.location}
รายละเอียด: ${obj.details || 'ไม่ระบุ'}
เบอร์ติดต่อ: ${obj.tel || 'ไม่ระบุ (ไม่สามารถติดตามได้)'}
สถานะ: 🟠รอดำเนินการ
${!obj.tel ? '\n⚠️ หมายเหตุ: ไม่มีเบอร์โทรติดต่อ' : ''}`;
            
            sendTelegramNotification(message);
        }
        
        return {
            success: true,
            data: recordData,
            id: newId
        };
    } catch (error) {
        console.error('Add record error:', error);
        logError('addRecord', error, obj);
        return { success: false, message: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' };
    }
}

function updateRecord(obj, sessionId) {
    try {
        // Validate admin session
        const session = validateSession(sessionId);
        if (!session.valid) {
            return { success: false, message: 'Session หมดอายุ กรุณา Login ใหม่' };
        }
        
        // Check permission
        if (!hasPermission(session.username, 'update_records') && !hasPermission(session.username, 'all')) {
            return { success: false, message: 'ไม่มีสิทธิ์อัพเดทข้อมูล' };
        }
        
        // หาข้อมูลเดิม
        const records = readJsonFromSheet('Data', record => record.id === obj.id);
        if (records.length === 0) {
            return { success: false, message: 'ไม่พบข้อมูล' };
        }
        
        const record = records[0];
        
        // Handle image upload - แก้ไขให้ไม่บังคับ
        let imageUrl = '';
        if (obj.imagedata) {
            try {
                const folderID = getConfigValue('folder_id');
                if (!folderID) {
                    return { success: false, message: 'ไม่พบการตั้งค่า Folder ID' };
                }
                
                const folder = DriveApp.getFolderById(folderID);
                const datafile = Utilities.base64Decode(obj.imagedata);
                const blob = Utilities.newBlob(datafile, obj.filetype, obj.filename);
                const file = folder.createFile(blob);
                imageUrl = 'https://lh5.googleusercontent.com/d/' + file.getId();
            } catch (imageError) {
                console.error('Image upload error:', imageError);
                // ไม่ return error แต่ดำเนินการต่อไปโดยไม่มีรูปภาพ
                console.log('Proceeding without image upload');
            }
        }
        
        // เตรียมข้อมูลที่จะอัพเดท
        const updateData = {
            status: obj.status,
            details_admin: obj.detailsAdmin || '',
            date_admin: obj.dateAdmin || '',
            assigned_to: session.username
        };
        
        // Set image based on status (ถ้ามีรูปภาพ)
        if (imageUrl) {
            if (obj.status === '🔵สำรวจหน้างาน/แก้ไข') {
                updateData.pic_onsite = imageUrl;
            } else if (obj.status === '🟢จบงาน') {
                updateData.pic_after = imageUrl;
            }
        }
        
        // อัพเดทข้อมูล
        const result = updateJsonInSheet('Data', obj.id, updateData);
        if (!result.success) {
            return { success: false, message: result.message };
        }
        
        // Send notification
        if (getConfigValue('notification_enabled')) {
            const message = `
📝 มีการอัพเดทงาน
รหัส: ${obj.id}
สถานะใหม่: ${obj.status}
รายละเอียดจากแอดมิน: ${obj.detailsAdmin}
วันที่คาดว่าเสร็จ: ${obj.dateAdmin}
อัพเดทโดย: ${session.username}`;
            
            sendTelegramNotification(message);
        }
        
        return {
            success: true,
            data: result.data,
            message: 'อัพเดทข้อมูลสำเร็จ'
        };
    } catch (error) {
        console.error('Update record error:', error);
        logError('updateRecord', error, obj);
        return { success: false, message: 'เกิดข้อผิดพลาดในการอัพเดทข้อมูล' };
    }
}

function findRecord(id) {
 try {
   const records = readJsonFromSheet('Data', record => record.id === id);
   if (records.length > 0) {
     return { success: true, data: records[0] };
   }
   return { success: false, message: 'ไม่พบข้อมูล' };
 } catch (error) {
   console.error('Find record error:', error);
   return { success: false, message: 'เกิดข้อผิดพลาดในการค้นหาข้อมูล' };
 }
}

function getAllRecords(sessionId) {
 try {
   // Validate admin session
   const session = validateSession(sessionId);
   if (!session.valid) {
     return { success: false, message: 'Session หมดอายุ กรุณา Login ใหม่' };
   }
   
   // Check permission
   if (!hasPermission(session.username, 'view_all') && !hasPermission(session.username, 'all')) {
     return { success: false, message: 'ไม่มีสิทธิ์เข้าถึงข้อมูล' };
   }
   
   const records = readJsonFromSheet('Data');
   
   return {
     success: true,
     data: records
   };
 } catch (error) {
   console.error('Get all records error:', error);
   logError('getAllRecords', error, { sessionId });
   return { success: false, message: 'เกิดข้อผิดพลาดในการดึงข้อมูล' };
 }
}

function getTrackingData(tel) {
    try {
        if (!tel || tel.trim() === '') {
            return { success: false, message: 'กรุณาระบุเบอร์โทรที่ต้องการค้นหา' };
        }
        
        const records = readJsonFromSheet('Data', record => record.tel === tel.trim());
        
        if (records.length > 0) {
            return { success: true, data: records };
        } else {
            return { 
                success: false, 
                message: 'ไม่พบข้อมูลสำหรับเบอร์โทรนี้ อาจเป็นเพราะ:\n• เบอร์โทรไม่ถูกต้อง\n• ไม่ได้ระบุเบอร์โทรตอนแจ้งปัญหา\n• ยังไม่เคยแจ้งปัญหา' 
            };
        }
    } catch (error) {
        console.error('Get tracking data error:', error);
        return { success: false, message: 'เกิดข้อผิดพลาดในการดึงข้อมูล' };
    }
}

// ===========================================
// LOCATION DATA MANAGEMENT (เดิม)
// ===========================================

function getLocationDropdownData() {
 try {
   const locations = readJsonFromSheet('Locations', loc => loc.active === true);
   return locations.map(loc => [loc.building, loc.location]);
 } catch (error) {
   console.error('Get location data error:', error);
   return getLocationData(); // fallback to static data
 }
}

// ===========================================
// SESSION MANAGEMENT - ปรับปรุงเพิ่ม permission
// ===========================================

// ปรับปรุง adminLogin ให้ fallback
function adminLogin(username, password) {
  try {
    // ตรวจสอบจากฐานข้อมูล Users ก่อน
    let users = readJsonFromSheet('Users', user => 
      user.username === username && user.password === password && user.active !== false);
    
    // ถ้าไม่พบใน Users sheet ให้ตรวจสอบจาก CONFIG เดิม
    if (users.length === 0 && CONFIG.ADMIN_USERS[username] === password) {
      console.log('User not found in database, trying legacy authentication for:', username);
      
      // สร้างข้อมูลผู้ใช้ใหม่
      const userData = {
        id: Utilities.getUuid(),
        username: username,
        password: password,
        role: username,
        name: CONFIG.USER_ROLES[username] ? CONFIG.USER_ROLES[username].name : username,
        permissions: CONFIG.USER_ROLES[username] ? CONFIG.USER_ROLES[username].permissions : ['all'],
        active: true,
        last_login: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      writeJsonToSheet('Users', userData);
      users = [userData];
    }
    
    if (users.length === 0) {
      return { success: false, message: 'รหัสผ่านไม่ถูกต้องหรือบัญชีถูกปิดใช้งาน' };
    }
    
    const user = users[0];
    
    const sessionId = generateSessionId();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + CONFIG.SESSION_TIMEOUT);
    
    // Clean expired sessions
    cleanExpiredSessions();
    
    // สร้าง session ใหม่
    const sessionData = {
      id: sessionId,
      username: username,
      role: user.role,
      permissions: user.permissions || ['all'],
      login_time: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      created_at: now.toISOString()
    };
    
    const result = writeJsonToSheet('Sessions', sessionData);
    if (!result.success) {
      return { success: false, message: 'เกิดข้อผิดพลาดในการสร้าง session' };
    }
    
    // อัพเดท last_login ของผู้ใช้
    updateJsonInSheet('Users', user.id, { last_login: now.toISOString() });
    
    return {
      success: true,
      sessionId: sessionId,
      username: username,
      role: user.role,
      permissions: user.permissions || ['all'],
      expiresAt: expiresAt.getTime()
    };
  } catch (error) {
    console.error('Login error:', error);
    logError('adminLogin', error, { username });
    return { success: false, message: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ' };
  }
}

function validateSession(sessionId) {
 try {
   if (!sessionId) return { valid: false };
   
   const sessions = readJsonFromSheet('Sessions', session => session.id === sessionId);
   
   if (sessions.length > 0) {
     const session = sessions[0];
     const expiresAt = new Date(session.expires_at);
     if (expiresAt > new Date()) {
       return {
         valid: true,
         username: session.username,
         role: session.role,
         permissions: session.permissions,
         expiresAt: expiresAt.getTime()
       };
     } else {
       // Remove expired session
       deleteJsonFromSheet('Sessions', sessionId);
       return { valid: false };
     }
   }
   
   return { valid: false };
 } catch (error) {
   console.error('Session validation error:', error);
   return { valid: false };
 }
}

function adminLogout(sessionId) {
 try {
   const result = deleteJsonFromSheet('Sessions', sessionId);
   return { success: true };
 } catch (error) {
   console.error('Logout error:', error);
   return { success: false };
 }
}

function deleteJsonFromSheet(sheetName, id) {
 try {
   const ss = SpreadsheetApp.getActiveSpreadsheet();
   const sheet = ss.getSheetByName(sheetName);
   if (!sheet) return { success: false };
   
   const data = sheet.getDataRange().getValues();
   
   for (let i = 1; i < data.length; i++) {
     try {
       const jsonStr = data[i][0];
       if (jsonStr && jsonStr.trim() !== '') {
         const parsed = JSON.parse(jsonStr);
         if (parsed.id === id) {
           sheet.deleteRow(i + 1);
           return { success: true };
         }
       }
     } catch (parseError) {
       console.error('JSON parse error at row', i, ':', parseError);
     }
   }
   
   return { success: false };
 } catch (error) {
   console.error('Delete JSON error:', error);
   return { success: false };
 }
}

function cleanExpiredSessions() {
 try {
   const ss = SpreadsheetApp.getActiveSpreadsheet();
   const sheet = ss.getSheetByName('Sessions');
   if (!sheet) return;
   
   const data = sheet.getDataRange().getValues();
   const now = new Date();
   
   for (let i = data.length - 1; i >= 1; i--) {
     try {
       const jsonStr = data[i][0];
       if (jsonStr && jsonStr.trim() !== '') {
         const session = JSON.parse(jsonStr);
         const expiresAt = new Date(session.expires_at);
         if (expiresAt <= now) {
           sheet.deleteRow(i + 1);
         }
       }
     } catch (parseError) {
       console.error('JSON parse error at row', i, ':', parseError);
     }
   }
 } catch (error) {
   console.error('Clean sessions error:', error);
 }
}

// ===========================================
// RATING & FEEDBACK - ใช้ JSON FORMAT (เดิม)
// ===========================================

function saveRating(id, rating, subject, type, recommend) {
 try {
   const reviewData = {
     id: Utilities.getUuid(),
     work_id: id,
     rating: rating,
     type: type,
     subject: subject,
     recommend: recommend || '',
     created_at: new Date().toISOString()
   };
   
   const result = writeJsonToSheet('Reviews', reviewData);
   if (!result.success) {
     return { success: false, message: 'เกิดข้อผิดพลาดในการบันทึกคะแนน' };
   }
   
   // Send notification
   const stars = '⭐'.repeat(rating);
   const message = `
${stars} การให้คะแนนใหม่
รหัสงาน: ${id}
ประเภท: ${type}
เรื่อง: ${subject}
คะแนน: ${rating}/5
ข้อเสนอแนะ: ${recommend}`;
   
   sendTelegramNotification(message);
   
   return { success: true };
 } catch (error) {
   console.error('Save rating error:', error);
   logError('saveRating', error, { id, rating, subject, type, recommend });
   return { success: false, message: 'เกิดข้อผิดพลาดในการบันทึกคะแนน' };
 }
}

function acceptResponse(id) {
 try {
   const updateData = {
     accept_status: 'รับทราบ'
   };
   
   const result = updateJsonInSheet('Data', id, updateData);
   if (!result.success) {
     return { success: false, message: result.message };
   }
   
   const message = `
✅ มีการรับทราบงาน
รหัสงาน: ${id}
ผู้รับทราบได้ตรวจสอบงานเรียบร้อยแล้ว`;
   
   sendTelegramNotification(message);
   
   return { success: true };
 } catch (error) {
   console.error('Accept response error:', error);
   logError('acceptResponse', error, { id });
   return { success: false, message: 'เกิดข้อผิดพลาดในการรับทราบงาน' };
 }
}

// ===========================================
// ERROR LOGGING (เดิม)
// ===========================================

function logError(functionName, error, additionalData = {}) {
 try {
   const errorData = {
     id: Utilities.getUuid(),
     function_name: functionName,
     error_message: error.toString(),
     error_stack: error.stack || '',
     additional_data: JSON.stringify(additionalData),
     created_at: new Date().toISOString()
   };
   
   writeJsonToSheet('Errors', errorData);
 } catch (logError) {
   console.error('Failed to log error:', logError);
 }
}

// ===========================================
// UTILITY FUNCTIONS (เดิม)
// ===========================================

function generateUniqueId() {
 const records = readJsonFromSheet('Data');
 
 let newId;
 if (records.length === 0) {
   newId = '001';
 } else {
   const maxId = Math.max(...records.map(r => parseInt(r.id) || 0));
   newId = (maxId + 1).toString().padStart(3, '0');
 }
 
 return newId;
}

function generateSessionId() {
 return Utilities.getUuid();
}

function sendTelegramNotification(message) {
 try {
   const botToken = getConfigValue('telegram_bot_token') || CONFIG.TELEGRAM_BOT_TOKEN;
   const chatId = getConfigValue('telegram_chat_id') || CONFIG.TELEGRAM_CHAT_ID;
   
   const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
   const payload = {
     chat_id: chatId,
     text: message,
     parse_mode: 'HTML'
   };
   
   const options = {
     method: 'POST',
     contentType: 'application/json',
     payload: JSON.stringify(payload)
   };
   
   UrlFetchApp.fetch(url, options);
 } catch (error) {
   console.error('Telegram notification error:', error);
   logError('sendTelegramNotification', error, { message });
 }
}

function getScriptUrl() {
 return ScriptApp.getService().getUrl();
}

// ===========================================
// MAIN ROUTING - เพิ่ม page ใหม่
// ===========================================

function doGet(e) {
 // Initialize sheets if they don't exist
 initializeSheets();
 
 const page = e.parameter.page || 'index';
 
 if (page === 'tracking') {
   return HtmlService.createTemplateFromFile('tracking')
     .evaluate()
     .addMetaTag('viewport', 'width=device-width, initial-scale=1')
     .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
     .setTitle(CONFIG.APP_NAME + ' - ติดตามงาน');
 }
 
 // Main page
 const template = HtmlService.createTemplateFromFile('index');
 template.locations = getLocationDropdownData();
 
 return template.evaluate()
   .addMetaTag('viewport', 'width=device-width, initial-scale=1')
   .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
   .setTitle(CONFIG.APP_NAME);
}

function include(filename) {
 return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ===========================================
// TESTING FUNCTIONS (เดิม + เพิ่มใหม่)
// ===========================================

function testInitialize() {
 const result = initializeSheets();
 console.log('Initialize result:', result);
}

function testNotification() {
 sendTelegramNotification('🧪 ทดสอบระบบแจ้งเตือน JSON Format');
}

function testJsonOperations() {
 // Test write
 const testData = {
   id: 'test001',
   name: 'Test Record',
   created_at: new Date().toISOString()
 };
 
 console.log('Write test:', writeJsonToSheet('Data', testData));
 
 // Test read
 console.log('Read test:', readJsonFromSheet('Data'));
 
 // Test update
 console.log('Update test:', updateJsonInSheet('Data', 'test001', { name: 'Updated Test Record' }));
}

function testDashboard() {
 // สร้าง session ทดสอบ
 const testSession = {
   id: 'test-session',
   username: 'admin',
   role: 'admin',
   permissions: ['all'],
   expires_at: new Date(Date.now() + 3600000).toISOString()
 };
 
 writeJsonToSheet('Sessions', testSession);
 
 const result = getDashboardData('test-session');
 console.log('Dashboard test:', result);
}

function testReports() {
 const testSession = {
   id: 'test-session-2',
   username: 'admin',
   role: 'admin',
   permissions: ['all'],
   expires_at: new Date(Date.now() + 3600000).toISOString()
 };
 
 writeJsonToSheet('Sessions', testSession);
 
 const dateFrom = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
 const dateTo = new Date().toISOString().split('T')[0];
 
 const result = getReportData('summary', dateFrom, dateTo, 'test-session-2');
 console.log('Report test:', result);
}



// Static location data (สำหรับ fallback) - เดิม
function getLocationData() {
 return [
   ['อาคาร A ชั้น 1', 'ห้องฉุกเฉิน'],
   ['อาคาร A ชั้น 1', 'ARI โซน A'],
   ['อาคาร A ชั้น 1', 'เวชระเบียนอาคาร A'],
   ['อาคาร A ชั้น 1', 'แผนกรังสี'],
   ['อาคาร A ชั้น 1', 'ห้องน้ำชั้น 1'],
   ['อาคาร A ชั้น 1', 'Food House'],
   ['อาคาร A ชั้น 1', 'ห้องน้ำหน้า Food House'],
   ['อาคาร A ชั้น 1', 'ห้อง TeleMed'],
   ['อาคาร A ชั้น 2', 'แผนกสูติ-นรีเวชกรรม'],
   ['อาคาร A ชั้น 2', 'แผนกARI เด็ก'],
   ['อาคาร A ชั้น 2', 'ศูนย์สุขภาพเด็ก'],
   ['อาคาร A ชั้น 2', 'ห้องน้ำชั้น 2'],
   ['อาคาร A ชั้น 2', 'แผนกเครื่องมือแพทย์'],
   ['อาคาร A ชั้น 2', 'แผนกจัดซื้อ'],
   ['อาคาร A ชั้น 3', 'ห้องผ่าตัด'],
   ['อาคาร A ชั้น 3', 'ห้องคลอดและทารกแรกเกิด'],
   ['อาคาร A ชั้น 3', 'แผนกศูนย์หัวใจ'],
   ['อาคาร A ชั้น 3', 'แผนกการตลาด'],
   ['อาคาร A ชั้น 4', 'หอผู้ป่วยในชั้น 4A'],
   ['อาคาร A ชั้น 5', 'หอผู้ป่วยในชั้น 5A'],
   ['อาคาร A ชั้น 6', 'หอผู้ป่วยในชั้น 6A'],
   ['อาคาร A ชั้น 7', 'ห้อง Lab'],
   ['อาคาร A ชั้นใต้ดิน', 'คลังเวชภัณฑ์'],
   ['อาคาร A ชั้นใต้ดิน', 'คลังยา'],
   ['อาคาร A ชั้นใต้ดิน', 'ห้องช่าง'],
   ['อาคาร B ชั้น 1', 'แผนก ARI อายุรกรรม'],
   ['อาคาร B ชั้น 1', 'แผนกอายุรกรรม'],
   ['อาคาร B ชั้น 1', 'แผนกศัลยกรรมกระดูกและข้อ'],
   ['อาคาร B ชั้น 1', 'เวชระเบียนอาคาร B'],
   ['อาคาร B ชั้น 1', 'ห้องยาชั้น 1'],
   ['อาคาร B ชั้น 1', 'การเงินนอกชั้น 1'],
   ['อาคาร B ชั้น 1', 'แผนก Admission'],
   ['อาคาร B ชั้น 1', 'ห้องน้ำชั้น1'],
   ['อาคาร B ชั้น 2', 'แผนกตา หู คอ จมูก'],
   ['อาคาร B ชั้น 2', 'แผนกศูนย์ส่งเสริมสุขภาพ'],
   ['อาคาร B ชั้น 2', 'แผนกผิวหนังและความงาม'],
   ['อาคาร B ชั้น 2', 'ห้องน้ำชั้น 2'],
   ['อาคาร B ชั้น 2', 'แผนกศูนย์หัวใจและหลอดเลือด'],
   ['อาคาร B ชั้น 2', 'ห้องยาชั้น 2'],
   ['อาคาร B ชั้น 2', 'การเงินนอกชั้น 2'],
   ['อาคาร B ชั้น 2', 'การเงินใน'],
   ['อาคาร B ชั้น 2', 'ศูนย์ประสานงานประกัน'],
   ['อาคาร B ชั้น 3', 'ห้องพักแพทย์'],
   ['อาคาร B ชั้น 3', 'แผนกศูนย์ระบบทางเดินอาหารและตับ'],
   ['อาคาร B ชั้น 3', 'แผนกไตเทียม'],
   ['อาคาร B ชั้น 3', 'แผนกไอซียู'],
   ['อาคาร B ชั้น 3', 'ห้องน้ำชั้น3'],
   ['อาคาร B ชั้น 3', 'ห้อง X-Team'],
   ['อาคาร B ชั้น 4', 'หอผู้ป่วยในชั้น 4B'],
   ['อาคาร B ชั้น 5', 'หอผู้ป่วยในชั้น 5B'],
   ['อาคาร B ชั้น 6', 'หอผู้ป่วยในชั้น 6B'],
   ['อาคาร B ชั้น 7', 'หอผู้ป่วยในชั้น 7B'],
   ['อาคาร B ชั้น 8', 'โถงทางเดิน'],
   ['อาคาร B ชั้น 8', 'ห้องเบรค'],
   ['อาคาร B ชั้น 8', 'ห้องน้ำหลังเคาน์เตอร์'],
   ['อาคาร B ชั้น 8', 'ห้อง B801-B811'],
   ['อาคาร B ชั้น 8', 'OPD lounge'],
   ['อาคาร B ชั้น 10', 'แผนกกายภาพ'],
   ['อาคาร B ชั้น 10', 'ห้องน้ำชั้น 10'],
   ['อาคาร B ชั้น 11', 'ห้องประชุม'],
   ['อาคาร B ชั้น 11', 'ห้องน้ำชาย'],
   ['อาคาร B ชั้น 11', 'ห้องน้ำหญิง'],
   ['อาคาร B ชั้น 11', 'โถงหน้าห้องประชุม'],
   ['อาคาร B ชั้นใต้ดิน', 'ห้องยา'],
   ['อาคารพลาซา ชั้น 1', 'ร้านค้าชั้น 1'],
   ['อาคารพลาซา ชั้น 1', 'ห้องน้ำชั้น 1'],
   ['อาคารพลาซา ชั้น 2', 'ร้านค้าชั้น 2'],
   ['อาคารพลาซา ชั้น 2', 'ห้องน้ำชั้น 2'],
   ['อาคารพลาซา ชั้น 3', 'แผนกทันตกรรม'],
   ['อาคารพลาซา ชั้น 3', 'ห้องน้ำชั้น 3'],
   ['อาคารพลาซา ชั้น 4', 'Office'],
   ['อาคารพลาซา ชั้น 4', 'ห้องน้ำชั้น 4'],
   ['อาคารพลาซา ชั้น 5', 'ห้องประชุม'],
   ['อาคารพลาซา ชั้น 5', 'ห้องน้ำชั้น 5'],
   ['อาคารพลาซา ชั้น 5', 'สำนักผู้อำนวยการ'],
   ['อาคารพลาซา ชั้น 5', 'แผนก NSO'],
   ['นอกอาคาร', 'ทางเดิน'],
   ['นอกอาคาร', 'ทางเดินรถ'],
   ['นอกอาคาร', 'ลานจอดรถ']
 ];
}