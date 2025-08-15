import { contextBridge, ipcRenderer } from 'electron'

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
try {
  contextBridge.exposeInMainWorld('MyTodo', {
    getTodos: () => ipcRenderer.invoke('get-todos'),
    addTodo: (todo) => ipcRenderer.invoke('add-todo', todo),
    deleteTodo: (id) => ipcRenderer.invoke('delete-todo', id),
    toggleComplete: (id) => ipcRenderer.invoke('is-completed', id)
  })
} catch (error) {
  console.error(error)
}
