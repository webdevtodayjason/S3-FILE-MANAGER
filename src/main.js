const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { S3Client, ListObjectsV2Command, DeleteObjectCommand, DeleteObjectsCommand, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const fs = require('fs');

let mainWindow;
let s3Client = null;
let currentConfig = null;

// Store for credentials
const CONFIG_PATH = path.join(app.getPath('userData'), 'config.json');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, '..', 'assets', 'TC-Logo-ICON-1024-no-bg.png'),
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1a1a2e'
  });

  // Set dock icon on macOS
  if (process.platform === 'darwin' && app.dock) {
    app.dock.setIcon(path.join(__dirname, '..', 'assets', 'TC-Logo-ICON-1024-no-bg.png'));
  }

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Open DevTools in development
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(() => {
  createWindow();
  loadConfig();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Load saved configuration
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
      currentConfig = config;
      initS3Client(config);
      mainWindow.webContents.on('did-finish-load', () => {
        mainWindow.webContents.send('config-loaded', {
          bucket: config.bucket,
          region: config.region,
          hasCredentials: true
        });
      });
    }
  } catch (error) {
    console.error('Error loading config:', error);
  }
}

// Save configuration
function saveConfig(config) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
    currentConfig = config;
  } catch (error) {
    console.error('Error saving config:', error);
  }
}

// Initialize S3 client
function initS3Client(config) {
  s3Client = new S3Client({
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey
    }
  });
}

// IPC Handlers

// Connect to S3
ipcMain.handle('connect-s3', async (event, config) => {
  try {
    initS3Client(config);

    // Test connection by listing objects
    const command = new ListObjectsV2Command({
      Bucket: config.bucket,
      MaxKeys: 1
    });

    await s3Client.send(command);
    saveConfig(config);

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// List objects in a folder
ipcMain.handle('list-objects', async (event, prefix = '') => {
  if (!s3Client || !currentConfig) {
    return { success: false, error: 'Not connected to S3' };
  }

  try {
    const command = new ListObjectsV2Command({
      Bucket: currentConfig.bucket,
      Prefix: prefix,
      Delimiter: '/'
    });

    const response = await s3Client.send(command);

    // Process folders (CommonPrefixes)
    const folders = (response.CommonPrefixes || []).map(cp => ({
      type: 'folder',
      key: cp.Prefix,
      name: cp.Prefix.replace(prefix, '').replace('/', ''),
      path: cp.Prefix
    }));

    // Process files (Contents)
    const files = (response.Contents || [])
      .filter(item => item.Key !== prefix) // Exclude the folder itself
      .map(item => ({
        type: 'file',
        key: item.Key,
        name: item.Key.replace(prefix, ''),
        path: item.Key,
        size: item.Size,
        lastModified: item.LastModified,
        extension: path.extname(item.Key).toLowerCase()
      }));

    return {
      success: true,
      data: {
        folders,
        files,
        prefix,
        bucket: currentConfig.bucket
      }
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Get signed URL for file preview
ipcMain.handle('get-preview-url', async (event, key) => {
  if (!s3Client || !currentConfig) {
    return { success: false, error: 'Not connected to S3' };
  }

  try {
    const command = new GetObjectCommand({
      Bucket: currentConfig.bucket,
      Key: key
    });

    const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
    return { success: true, url };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Delete single file
ipcMain.handle('delete-file', async (event, key) => {
  if (!s3Client || !currentConfig) {
    return { success: false, error: 'Not connected to S3' };
  }

  try {
    const command = new DeleteObjectCommand({
      Bucket: currentConfig.bucket,
      Key: key
    });

    await s3Client.send(command);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Delete multiple files
ipcMain.handle('delete-files', async (event, keys) => {
  if (!s3Client || !currentConfig) {
    return { success: false, error: 'Not connected to S3' };
  }

  try {
    const command = new DeleteObjectsCommand({
      Bucket: currentConfig.bucket,
      Delete: {
        Objects: keys.map(key => ({ Key: key })),
        Quiet: false
      }
    });

    const response = await s3Client.send(command);
    return {
      success: true,
      deleted: response.Deleted?.length || 0,
      errors: response.Errors || []
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Delete folder (all objects with prefix)
ipcMain.handle('delete-folder', async (event, prefix) => {
  if (!s3Client || !currentConfig) {
    return { success: false, error: 'Not connected to S3' };
  }

  try {
    // First, list all objects with this prefix
    let allKeys = [];
    let continuationToken = null;

    do {
      const listCommand = new ListObjectsV2Command({
        Bucket: currentConfig.bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken
      });

      const listResponse = await s3Client.send(listCommand);

      if (listResponse.Contents) {
        allKeys = allKeys.concat(listResponse.Contents.map(item => item.Key));
      }

      continuationToken = listResponse.NextContinuationToken;
    } while (continuationToken);

    if (allKeys.length === 0) {
      return { success: true, deleted: 0 };
    }

    // Delete in batches of 1000 (S3 limit)
    let totalDeleted = 0;
    for (let i = 0; i < allKeys.length; i += 1000) {
      const batch = allKeys.slice(i, i + 1000);
      const deleteCommand = new DeleteObjectsCommand({
        Bucket: currentConfig.bucket,
        Delete: {
          Objects: batch.map(key => ({ Key: key })),
          Quiet: true
        }
      });

      await s3Client.send(deleteCommand);
      totalDeleted += batch.length;
    }

    return { success: true, deleted: totalDeleted };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Get bucket statistics
ipcMain.handle('get-stats', async (event, prefix = '') => {
  if (!s3Client || !currentConfig) {
    return { success: false, error: 'Not connected to S3' };
  }

  try {
    let totalSize = 0;
    let totalFiles = 0;
    let continuationToken = null;

    do {
      const command = new ListObjectsV2Command({
        Bucket: currentConfig.bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken
      });

      const response = await s3Client.send(command);

      if (response.Contents) {
        totalFiles += response.Contents.length;
        totalSize += response.Contents.reduce((sum, item) => sum + (item.Size || 0), 0);
      }

      continuationToken = response.NextContinuationToken;
    } while (continuationToken);

    return {
      success: true,
      data: {
        totalFiles,
        totalSize,
        bucket: currentConfig.bucket,
        prefix
      }
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Show confirmation dialog
ipcMain.handle('show-confirm', async (event, options) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    buttons: ['Cancel', 'Delete'],
    defaultId: 0,
    cancelId: 0,
    title: options.title || 'Confirm Delete',
    message: options.message || 'Are you sure?',
    detail: options.detail || ''
  });

  return result.response === 1;
});

// Open URL in browser
ipcMain.handle('open-external', async (event, url) => {
  await shell.openExternal(url);
});

// Disconnect
ipcMain.handle('disconnect', async () => {
  s3Client = null;
  currentConfig = null;
  if (fs.existsSync(CONFIG_PATH)) {
    fs.unlinkSync(CONFIG_PATH);
  }
  return { success: true };
});

// Upload file
ipcMain.handle('upload-file', async (event, { key, filePath }) => {
  if (!s3Client || !currentConfig) {
    return { success: false, error: 'Not connected to S3' };
  }

  try {
    const fileContent = fs.readFileSync(filePath);
    const command = new PutObjectCommand({
      Bucket: currentConfig.bucket,
      Key: key,
      Body: fileContent
    });

    await s3Client.send(command);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Create folder
ipcMain.handle('create-folder', async (event, folderKey) => {
  if (!s3Client || !currentConfig) {
    return { success: false, error: 'Not connected to S3' };
  }

  try {
    // In S3, folders are created by putting an empty object with a trailing slash
    const command = new PutObjectCommand({
      Bucket: currentConfig.bucket,
      Key: folderKey.endsWith('/') ? folderKey : folderKey + '/',
      Body: ''
    });

    await s3Client.send(command);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Show file dialog for upload
ipcMain.handle('show-open-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'] },
      { name: 'Videos', extensions: ['mp4', 'mov', 'avi', 'webm'] },
      { name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'txt'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (result.canceled) {
    return { success: false, canceled: true };
  }

  return {
    success: true,
    files: result.filePaths.map(filePath => ({
      path: filePath,
      name: path.basename(filePath)
    }))
  };
});
