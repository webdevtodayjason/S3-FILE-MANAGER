const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // S3 Connection
  connectS3: (config) => ipcRenderer.invoke('connect-s3', config),
  disconnect: () => ipcRenderer.invoke('disconnect'),

  // File Operations
  listObjects: (prefix) => ipcRenderer.invoke('list-objects', prefix),
  getPreviewUrl: (key) => ipcRenderer.invoke('get-preview-url', key),
  deleteFile: (key) => ipcRenderer.invoke('delete-file', key),
  deleteFiles: (keys) => ipcRenderer.invoke('delete-files', keys),
  deleteFolder: (prefix) => ipcRenderer.invoke('delete-folder', prefix),

  // Stats
  getStats: (prefix) => ipcRenderer.invoke('get-stats', prefix),

  // Dialogs
  showConfirm: (options) => ipcRenderer.invoke('show-confirm', options),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),

  // Upload & Create
  showOpenDialog: () => ipcRenderer.invoke('show-open-dialog'),
  uploadFile: (key, filePath) => ipcRenderer.invoke('upload-file', { key, filePath }),
  createFolder: (folderKey) => ipcRenderer.invoke('create-folder', folderKey),

  // Events
  onConfigLoaded: (callback) => ipcRenderer.on('config-loaded', (event, data) => callback(data))
});
