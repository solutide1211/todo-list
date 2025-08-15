import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
const fs = require('fs')
// 数据文件路径：用户数据目录下的 todos.json
const DATA_FILE = join(app.getPath('userData'), 'todos.json')

// 读取数据
const loadTodos = () => {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf-8')
    const parsed = JSON.parse(data)

    // 确保数据格式正确
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.warn('无法读取 todos.json，使用默认数据', err)
    return []
  }
}
const saveTodos = (todos) => {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2), 'utf-8')
    console.log('💾 数据已保存到:', DATA_FILE)
  } catch (err) {
    console.error('保存数据失败:', err)
  }
}
let todoList = loadTodos()

function createWindow() {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC 通信  main主进程  -> 预加载  -> 渲染进程
/**
 * 获取待办事项列表,
 */
// TODO 后续从文件中读取
ipcMain.handle('get-todos', () => {
  return todoList
})

// 添加todo事项
ipcMain.handle('add-todo', (_, todo) => {
  todoList.push(todo)
  saveTodos(todoList)
  return todoList
})
// 删除todo事项
ipcMain.handle('delete-todo', (todo, id) => {
  // 找到对应项的索引
  const index = todoList.findIndex((todo) => todo.id === id)
  if (index !== -1) {
    todoList.splice(index, 1) // 删除该项
  }
  saveTodos(todoList)
})
// 是否完成  状态切换
ipcMain.handle('is-completed', (_, id) => {
  const todo = todoList.find((t) => t.id === id)
  if (todo) {
    todo.isComplete = !todo.isComplete
    saveTodos(todoList)
    return todo
  }
  return null
})
